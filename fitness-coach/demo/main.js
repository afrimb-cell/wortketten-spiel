// Demo-Version: Die echte Server-Logik (server/api.js) läuft im Browser, die Datenbank ist SQLite (sql.js).
// Anfragen der App an API_BASE werden abgefangen und an den Router weitergegeben. Daten bleiben im Browser (IndexedDB).
import { setSqlJs, setInitialBytes, currentDb } from './shims/sqlite.js';
import { API_BASE } from './shims/config.js';
import { openDb } from '../server/db.js';
import { createApi } from '../server/api.js';

const DEMO = { name: 'Lena', email: 'demo@fitness-coach.ch', password: 'demo1234' };
const DB_KEY = 'fitness-coach-demo-db';

/* ---------- Speicher: localStorage-Ersatz, falls der Browser ihn sperrt ---------- */
(() => {
  try { localStorage.setItem('__t', '1'); localStorage.removeItem('__t'); return; } catch { /* Ersatz nötig */ }
  class MemStorage {
    getItem(k) { return Object.prototype.hasOwnProperty.call(this, k) ? this[k] : null; }
    setItem(k, v) { this[k] = String(v); }
    removeItem(k) { delete this[k]; }
    clear() { for (const k of Object.keys(this)) delete this[k]; }
    key(i) { return Object.keys(this)[i] ?? null; }
    get length() { return Object.keys(this).length; }
  }
  try { Object.defineProperty(window, 'localStorage', { value: new MemStorage(), configurable: true }); } catch { /* ignorieren */ }
})();

/* ---------- IndexedDB für die Datenbank-Datei ---------- */
const idb = () => new Promise((resolve, reject) => {
  try {
    const r = indexedDB.open('fitness-coach-demo', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  } catch (e) { reject(e); }
});
const idbGet = async (k) => { const d = await idb(); return new Promise((res, rej) => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); };
const idbSet = async (k, v) => { const d = await idb(); return new Promise((res, rej) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = res; t.onerror = () => rej(t.error); }); };
const idbDel = async (k) => { const d = await idb(); return new Promise((res) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').delete(k); t.oncomplete = res; t.onerror = res; }); };

let saveTimer = null;
const scheduleSave = () => {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    const db = currentDb();
    if (!db?.dirty) return;
    db.dirty = false;
    idbSet(DB_KEY, db.export()).catch(() => {});
  }, 500);
};

/* ---------- SQLite laden (sql.js, asm.js-Build vom CDN – funktioniert ohne WebAssembly) ---------- */
export const SQLJS_URL = 'https://cdn.jsdelivr.net/npm/sql.js@1.17.0/dist/sql-asm.js';
const loadScript = (src) => new Promise((res, rej) => { const s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = () => rej(new Error('SQLite konnte nicht geladen werden')); document.head.appendChild(s); });
async function loadSql() {
  await loadScript(SQLJS_URL);
  return window.initSqlJs();
}

/* ---------- Anfrage an den Router ---------- */
let router = null;
function dispatch(method, url, body, headers = {}) {
  const u = new URL(url, API_BASE);
  const h = Object.fromEntries(Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v]));
  const req = {
    method, path: u.pathname.replace(/^\/api/, '') || '/', originalUrl: u.pathname + u.search,
    query: Object.fromEntries(u.searchParams), body: body ?? {}, headers: h, params: {},
    ip: 'demo', protocol: 'https', get: (k) => (k.toLowerCase() === 'host' ? u.host : h[k.toLowerCase()]),
  };
  return new Promise((resolve) => {
    let done = false;
    const out = { status: 200, headers: {}, body: null };
    const finish = (b) => { if (done) return; done = true; out.body = b; resolve(out); };
    const res = {
      get statusCode() { return out.status; },
      status(c) { out.status = c; return res; },
      setHeader(k, v) { out.headers[k.toLowerCase()] = String(v); return res; },
      type(t) { out.headers['content-type'] = t === 'html' ? 'text/html; charset=utf-8' : t; return res; },
      json(o) { out.headers['content-type'] = 'application/json; charset=utf-8'; finish(JSON.stringify(o)); },
      send(b) { if (b && typeof b === 'object') return res.json(b); out.headers['content-type'] ||= 'text/html; charset=utf-8'; finish(String(b ?? '')); },
      end() { finish(null); },
    };
    router.handle(req, res, (err) => {
      if (err) { console.error(err); res.status(err.status || 500).json({ error: err.status ? err.message : 'Interner Fehler' }); }
      else res.status(404).json({ error: 'Nicht gefunden' });
    });
  });
}

/* ---------- Demo-Daten ---------- */
const pad = (n) => String(n).padStart(2, '0');
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
let seedN = 7;
const rnd = () => { seedN = (seedN * 16807) % 2147483647; return (seedN - 1) / 2147483646; };

async function seed(db) {
  const call = async (method, path, body, token) => {
    const r = await dispatch(method, '/api' + path, body, token ? { authorization: `Bearer ${token}` } : {});
    return r.body ? JSON.parse(r.body) : null;
  };
  const { token, user } = await call('POST', '/auth/register', DEMO);
  await call('PUT', '/profile', {
    age: 34, sex: 'w', height: 168, weight: 72, target_weight: 66, body_fat: 29, goal: 'abnehmen', level: 2, job_activity: 'sitzend',
    days_per_week: 3, session_minutes: 60, location: 'gym', equipment: [], injuries: [], diet: 'normal', allergies: [], dislikes: [],
  }, token);

  const DAYS = 27;
  const today = new Date(); today.setHours(12, 0, 0, 0);
  const start = addDays(today, -DAYS);
  const startTs = `${iso(start)} 08:00:00`;
  for (const t of ['users', 'profiles', 'plans', 'meal_plans']) {
    try { db.prepare(`UPDATE ${t} SET created_at = ? WHERE ${t === 'users' ? 'id' : 'user_id'} = ?`).run(startTs, user.id); } catch { /* Spalte fehlt */ }
  }
  db.prepare("UPDATE checkins SET date = ? WHERE user_id = ? AND source = 'onboarding'").run(iso(start), user.id);

  const { plan } = await call('GET', '/plan', null, token);
  const { plan: meals } = await call('GET', '/mealplan', null, token);
  const workouts = [];
  let weight = 72;
  for (let i = 0; i < DAYS - 1; i++) { // bis gestern
    const d = addDays(start, i + 1);
    const date = iso(d);
    const dow = (d.getDay() + 6) % 7;
    const week = Math.floor(i / 7);
    const day = plan.week[dow];
    // Training (in Woche 2 eine Einheit ausgelassen)
    if (day.type !== 'rest' && !(week === 1 && dow === 2)) {
      const exercises = day.exercises.map((e) => ({
        exerciseId: e.exerciseId,
        sets: Array.from({ length: e.sets }, (_, s) => (e.durationS
          ? { duration_s: e.durationS + week * 5, target_reps: null, completed: true }
          : { weight: e.weight ? e.weight + (week >= 2 ? 2.5 : 0) : null, reps: Math.min(e.repsMax, e.repsMin + week + (s === 0 ? 1 : 0)), target_reps: e.repsMax, target_weight: e.weight, completed: true })),
      }));
      workouts.push({ date, title: day.title, day_key: day.key, planId: plan.id, duration_min: 52 + Math.round(rnd() * 12), rating: 3 + Math.round(rnd() * 2), exercises, client_id: `seed-w-${date}`, started_at: `${date}T17:30:00`, finished_at: `${date}T18:30:00` });
    }
    for (const w of workouts.splice(0)) await call('POST', '/workouts', w, token);
    // Ernährung aus dem Plan (an manchen Tagen ohne Snack bzw. ein Tag gar nicht erfasst)
    if (i !== 10) {
      for (const meal of Object.keys(meals.days[dow].meals)) {
        if (meal === 'snack' && rnd() < 0.35) continue;
        await call('POST', '/mealplan/log', { day: dow, meal, date, client_id: `seed-m-${date}-${meal}` }, token);
      }
    }
    await call('POST', '/water', { ml: 1500 + Math.round(rnd() * 8) * 125, date, client_id: `seed-h2o-${date}` }, token);
    // Gewicht: wöchentlicher Check-in plus gelegentliche Messungen
    weight -= 0.07 + rnd() * 0.06;
    if (dow === 6 || i % 3 === 0) {
      const body = { weight: Math.round((weight + (rnd() - 0.5) * 0.4) * 10) / 10, date, client_id: `seed-c-${date}` };
      if (dow === 6) Object.assign(body, { waist: Math.round(86 - i * 0.12), energy: 4, sleep: 7 });
      await call('POST', '/checkins', body, token);
    }
  }
  // Apple-Health-Werte (Schritte, Schlaf, Ruhepuls) und zwei Läufe
  const daily = [], hw = [];
  for (let i = 0; i <= DAYS; i++) {
    const d = addDays(start, i + 1);
    if (d > today) break;
    daily.push({ date: iso(d), steps: i === DAYS - 1 ? 4210 : 6500 + Math.round(rnd() * 5500), active_kcal: 280 + Math.round(rnd() * 320), sleep_hours: Math.round((6.4 + rnd() * 1.6) * 10) / 10, resting_hr: Math.round(62 - i * 0.12 - rnd() * 2) });
    if ((d.getDay() === 6 || d.getDay() === 2) && i < DAYS - 1) hw.push({ id: `seed-run-${i}`, type: d.getDay() === 6 ? 'running' : 'cycling', date: iso(d), start: `${iso(d)}T07:15:00`, duration_min: d.getDay() === 6 ? 31 : 44, kcal: d.getDay() === 6 ? 330 : 390, distance_km: d.getDay() === 6 ? 5.1 : 14.6, source_name: 'Apple Watch' });
  }
  await call('POST', '/integrations/health', { source: 'apple_health', daily, workouts: hw }, token);
  // Heute: Frühstück und etwas Wasser
  const tdow = (today.getDay() + 6) % 7;
  await call('POST', '/mealplan/log', { day: tdow, meal: 'fruehstueck', date: iso(today), client_id: `seed-m-${iso(today)}-f` }, token);
  await call('POST', '/water', { ml: 750, date: iso(today), client_id: `seed-h2o-${iso(today)}` }, token);
  return token;
}

/* ---------- Start ---------- */
const ready = (async () => {
  setSqlJs(await loadSql());
  let bytes = null;
  try { bytes = await idbGet(DB_KEY); } catch { /* kein IndexedDB */ }
  if (bytes) setInitialBytes(bytes);
  const db = openDb(':memory:');
  router = createApi(db);
  if (!bytes) {
    const token = await seed(db);
    localStorage.setItem('fc_token', token);
    db.dirty = true; scheduleSave();
  }
})();

const realFetch = window.fetch.bind(window);
window.fetch = async (input, init = {}) => {
  const url = typeof input === 'string' ? input : input.url;
  if (!url.startsWith(API_BASE)) return realFetch(input, init);
  await ready;
  const method = (init.method || 'GET').toUpperCase();
  const r = await dispatch(method, url.slice(API_BASE.length), init.body ? JSON.parse(init.body) : undefined, init.headers || {});
  if (method !== 'GET') scheduleSave();
  return new Response(r.status === 204 ? null : r.body, { status: r.status, headers: r.headers });
};
window.addEventListener('pagehide', () => { const db = currentDb(); if (db?.dirty) { db.dirty = false; idbSet(DB_KEY, db.export()).catch(() => {}); } });

/* ---------- Hinweisleiste ---------- */
const bar = document.createElement('div');
bar.className = 'demo-bar';
bar.innerHTML = '<span><b>Demo</b> · läuft komplett in deinem Browser · Anmeldung: demo@fitness-coach.ch / demo1234</span><button type="button" data-demo-reset>Zurücksetzen</button>';
document.body.prepend(bar);
const resetBtn = bar.querySelector('[data-demo-reset]');
resetBtn.addEventListener('click', async () => {
  if (resetBtn.dataset.confirm !== '1') { resetBtn.dataset.confirm = '1'; resetBtn.textContent = 'Wirklich alles zurücksetzen?'; setTimeout(() => { resetBtn.dataset.confirm = ''; resetBtn.textContent = 'Zurücksetzen'; }, 4000); return; }
  clearTimeout(saveTimer);
  const db = currentDb(); if (db) db.dirty = false;
  await idbDel(DB_KEY).catch(() => {});
  try { localStorage.clear(); } catch { /* ignorieren */ }
  location.hash = '';
  location.reload();
});

ready.then(() => import('../public/js/app.js')).catch((e) => {
  console.error(e);
  document.getElementById('app').innerHTML = '<p style="padding:24px;color:#f1f3f4">Die Demo konnte nicht gestartet werden. Bitte Seite neu laden.</p>';
});
