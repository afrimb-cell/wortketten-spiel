import { API_BASE } from './config.js';
// API-Client mit Token-Verwaltung, Offline-Zwischenspeicher und Warteschlange für Trainings
const KEY = 'fc_token';
export const auth = {
  get token() { return localStorage.getItem(KEY); },
  set(t) {
    if (t) localStorage.setItem(KEY, t);
    else { localStorage.removeItem(KEY); offline.clear(); }
  },
};

export class ApiError extends Error { constructor(status, msg, data) { super(msg); this.status = status; this.data = data; } }

/* ---------- Offline-Unterstützung ---------- */
// GET-Antworten dieser Pfade werden lokal gespeichert und ohne Netz wiederverwendet
const CACHEABLE = [/^\/foods\/recent$/, /^\/diary\?date=\d{4}-\d{2}-\d{2}$/, /^\/progress$/, /^\/me$/, /^\/meta$/, /^\/dashboard$/, /^\/plan$/, /^\/workout\/prepare\?dow=\d$/, /^\/exercises(\/[\w-]+)?$/, /^\/mealplan$/, /^\/shopping-list/, /^\/profile$/, /^\/warmups$/];
// POST-Anfragen, die ohne Netz in die Warteschlange dürfen (müssen idempotent sein → client_id)
const QUEUEABLE = [/^\/workouts$/, /^\/diary$/, /^\/water$/, /^\/checkins$/, /^\/mealplan\/log$/];
const CK = 'fc_cache:';
const OUTBOX = 'fc_outbox';

export const offline = {
  get(path) { try { return JSON.parse(localStorage.getItem(CK + path)); } catch { return null; } },
  put(path, data) {
    try { localStorage.setItem(CK + path, JSON.stringify({ t: Date.now(), data })); } catch { this.prune(); }
  },
  prune() { // Speicher voll: älteste Einträge entfernen
    const keys = Object.keys(localStorage).filter((k) => k.startsWith(CK)).map((k) => [k, offline.get(k.slice(CK.length))?.t || 0]).sort((a, b) => a[1] - b[1]);
    keys.slice(0, Math.ceil(keys.length / 2)).forEach(([k]) => localStorage.removeItem(k));
  },
  clear() {
    Object.keys(localStorage).filter((k) => k.startsWith(CK)).forEach((k) => localStorage.removeItem(k));
  },
  outbox() { try { return JSON.parse(localStorage.getItem(OUTBOX)) || []; } catch { return []; } },
  setOutbox(list) { list.length ? localStorage.setItem(OUTBOX, JSON.stringify(list)) : localStorage.removeItem(OUTBOX); },
  usedCache: false, // true, wenn die letzte Ansicht aus dem Zwischenspeicher kam
  owner: null,      // Benutzer-ID: Warteschlangen-Einträge werden nur für dieses Konto gesendet
  pending() { return this.mine().length; },
  mine() { return this.outbox().filter((x) => x.owner === this.owner); },
  dequeue(clientId) { this.setOutbox(this.outbox().filter((x) => x.body.client_id !== clientId)); },
};

const emit = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));
// Verbindungsstatus: meldet Wechsel zwischen online und offline (für Banner & Synchronisation)
let isOffline = false;
const setOffline = (v) => { if (v !== isOffline) { isOffline = v; emit('fc:offline', v); } };
export const connection = { get offline() { return isOffline; } };

const localToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/* Noch nicht synchronisierte Einträge in zwischengespeicherte Daten einrechnen (sofortige Anzeige) */
function applyPending(path, data) {
  const items = offline.mine();
  if (!items.length || !data) return data;
  const add = (tot, n) => { for (const k of ['kcal', 'protein', 'carbs', 'fat']) tot[k] = (tot[k] || 0) + (n[k] || 0); tot.n = (tot.n || 0) + 1; };
  const entryOf = (x) => ({ id: `q-${x.body.client_id}`, meal: x.body.meal, pending: true, ...(x.body._display || {}) });
  const m = /^\/diary\?date=(.+)$/.exec(path);
  if (m) {
    const out = { ...data, entries: [...data.entries], totals: { ...data.totals } };
    for (const x of items) {
      if (x.body.date !== m[1]) continue;
      if ((x.path === '/diary' || x.path === '/mealplan/log') && x.body._display) { const e = entryOf(x); out.entries.push(e); add(out.totals, e); }
      if (x.path === '/water') out.water = Math.max(0, out.water + x.body.ml);
    }
    return out;
  }
  if (path === '/dashboard' && data.today) {
    const t = { ...data.today, nutrition: { ...data.today.nutrition } };
    for (const x of items) {
      if (x.body.date !== t.date) continue;
      if ((x.path === '/diary' || x.path === '/mealplan/log') && x.body._display) add(t.nutrition, x.body._display);
      if (x.path === '/water') t.water = Math.max(0, t.water + x.body.ml);
    }
    return { ...data, today: t };
  }
  return data;
}

export async function api(path, { method = 'GET', body, signal } = {}) {
  // Anfragen, die offline in die Warteschlange dürfen, bekommen eine Client-ID (idempotent) und ein festes Datum
  if (method === 'POST' && body && QUEUEABLE.some((re) => re.test(path))) {
    body = { ...body, client_id: body.client_id || newClientId(), date: body.date || localToday() };
  }
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth.token) headers.Authorization = `Bearer ${auth.token}`;
  let res;
  try {
    res = await fetch(`${API_BASE}/api${path}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, signal });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    // Kein Netz: aus dem Zwischenspeicher lesen bzw. in die Warteschlange legen
    if (method === 'GET' && auth.token && CACHEABLE.some((re) => re.test(path))) {
      const c = offline.get(path);
      if (c) { offline.usedCache = true; setOffline(true); return Array.isArray(c.data) ? c.data : applyPending(path, { ...c.data, _offline: c.t }); }
    }
    if (method === 'POST' && auth.token && offline.owner && QUEUEABLE.some((re) => re.test(path)) && body?.client_id) {
      const box = offline.outbox().filter((x) => x.body.client_id !== body.client_id);
      box.push({ path, body, owner: offline.owner, t: Date.now() });
      offline.setOutbox(box);
      setOffline(true);
      emit('fc:outbox', box.length);
      emit('fc:logged', { path, body });
      return { queued: true };
    }
    setOffline(true);
    throw new ApiError(0, 'Keine Verbindung zum Server. Bitte Internetverbindung prüfen.');
  }
  setOffline(false);
  let data = null;
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) data = await res.json();
  if (!res.ok) {
    if (res.status === 401 && auth.token && !path.startsWith('/auth/')) {
      auth.set(null);
      window.dispatchEvent(new Event('fc:logout'));
    }
    throw new ApiError(res.status, data?.error || `Fehler ${res.status}`, data);
  }
  if (method === 'GET' && CACHEABLE.some((re) => re.test(path))) offline.put(path, data);
  if (method === 'POST' && body?.client_id) emit('fc:logged', { path, body });
  return data;
}
api.get = (p, o) => api(p, o);
api.post = (p, body) => api(p, { method: 'POST', body: body ?? {} });
api.put = (p, body) => api(p, { method: 'PUT', body });
api.del = (p, body) => api(p, { method: 'DELETE', body });

/** Offline gespeicherte Trainings hochladen. Liefert die Anzahl erfolgreich übertragener Einträge. */
let flushing = null;
export function flushOutbox() {
  if (flushing) return flushing;
  flushing = (async () => {
    let sent = 0;
    if (!auth.token || !offline.owner) return 0;
    for (const item of offline.outbox().filter((x) => x.owner === offline.owner)) {
      try {
        const headers = { 'Content-Type': 'application/json', Accept: 'application/json', Authorization: `Bearer ${auth.token}` };
        const r = await fetch(`${API_BASE}/api${item.path}`, { method: 'POST', headers, body: JSON.stringify(item.body) });
        if (r.ok || (r.status >= 400 && r.status < 500 && r.status !== 401 && r.status !== 429)) {
          // erfolgreich oder dauerhaft ungültig → aus der Warteschlange entfernen
          offline.setOutbox(offline.outbox().filter((x) => x.body.client_id !== item.body.client_id));
          if (r.ok) sent++;
        }
      } catch { break; } // weiterhin offline
    }
    return sent;
  })().finally(() => { flushing = null; });
  return flushing;
}

export const newClientId = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`);
