// App-Shell, Routing und Sitzungsverwaltung
import { api, auth, offline, flushOutbox } from './api.js';
import { icon, esc, toast } from './ui.js';
import { isNative, startHealthAutoSync } from './native.js';
import { API_BASE } from './config.js';

export const ctx = { user: null, meta: null, ai: false };

const NAV = [
  ['dashboard', 'Dashboard', 'home'],
  ['training', 'Training', 'dumbbell'],
  ['exercises', 'Übungen', 'list'],
  ['nutrition', 'Ernährung', 'apple'],
  ['progress', 'Fortschritt', 'chart'],
  ['coach', 'KI-Coach', 'bot'],
  ['profile', 'Profil', 'user'],
];

const ROUTES = {
  dashboard: () => import('./views/dashboard.js'),
  training: () => import('./views/training.js'),
  exercises: () => import('./views/exercises.js'),
  nutrition: () => import('./views/nutrition.js'),
  progress: () => import('./views/progress.js'),
  coach: () => import('./views/coach.js'),
  profile: () => import('./views/profile.js'),
};

const app = document.getElementById('app');
let cleanup = null;

export function navigate(path) {
  if (location.hash !== `#/${path}`) location.hash = `#/${path}`;
  else route();
}

function shell() {
  if (document.querySelector('.shell')) return document.querySelector('.main');
  app.innerHTML = `<div class="shell">
    <nav class="nav" aria-label="Hauptmenü">
      <div class="brand"><div class="logo-dot">F</div>Fitness Coach</div>
      ${NAV.map(([k, n, i]) => `<a href="#/${k}" data-nav="${k}">${icon(i)}<span>${esc(n)}</span></a>`).join('')}
    </nav>
    <main class="main" id="main" tabindex="-1"></main></div>`;
  return document.querySelector('.main');
}

// Verbindungs-Banner & Synchronisation offline gespeicherter Trainings
function netBanner(show) {
  let el = document.querySelector('.net-banner');
  if (!show) { el?.remove(); return; }
  if (!el) {
    el = document.createElement('div');
    el.className = 'net-banner'; el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  const n = offline.pending();
  el.textContent = `Offline – du siehst gespeicherte Daten.${n ? ` ${n === 1 ? '1 Eintrag wird' : `${n} Einträge werden`} synchronisiert, sobald du wieder online bist.` : ''}`;
}
async function sync() {
  if (!offline.pending()) return;
  const sent = await flushOutbox();
  if (sent) {
    toast(sent > 1 ? `☁️ ${sent} offline gespeicherte Einträge synchronisiert` : '☁️ Offline gespeicherter Eintrag synchronisiert', 'ok', 3500);
    if (!document.querySelector('.live')) route();
  }
}
window.addEventListener('fc:offline', (e) => { netBanner(e.detail); if (!e.detail) sync(); });
window.addEventListener('offline', () => netBanner(true));
window.addEventListener('fc:outbox', () => { if (document.querySelector('.net-banner')) netBanner(true); });
window.addEventListener('online', () => { netBanner(false); sync(); });

// Im Hintergrund alles laden, was fürs Training ohne Netz nötig ist
let prefetched = false;
let healthStarted = false;
async function prefetch() {
  if (prefetched || !navigator.onLine) return;
  prefetched = true;
  try {
    const { plan } = await api.get('/plan');
    for (const d of plan.week.filter((x) => x.type !== 'rest')) await api.get(`/workout/prepare?dow=${d.dow}`).catch(() => {});
    await api.get('/exercises').catch(() => {});
    await api.get('/mealplan').catch(() => {});
    await api.get('/foods/recent').catch(() => {});
    await api.get('/progress').catch(() => {});
    const t = new Date(); const iso = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
    await api.get(`/diary?date=${iso}`).catch(() => {});
  } catch { prefetched = false; }
}

async function route() {
  if (cleanup) { try { cleanup(); } catch { /* ignore */ } cleanup = null; }
  if (!auth.token || !ctx.user) return showAuth();
  if (!ctx.hasProfile) return showOnboarding();
  offline.owner = ctx.user.id;
  offline.put('/me', { user: ctx.user, hasProfile: ctx.hasProfile, ai: ctx.ai }); // Anmeldestatus für Offline-Start
  if (offline.pending() && navigator.onLine) sync();
  setTimeout(prefetch, 2500);
  if (!healthStarted) { healthStarted = true; startHealthAutoSync(); }
  const [name, ...params] = (location.hash.replace(/^#\/?/, '') || 'dashboard').split('/');
  const loader = ROUTES[name] || ROUTES.dashboard;
  // Frisches Element pro Ansicht, damit keine Event-Listener der vorherigen Ansicht übrig bleiben
  const old = shell();
  const main = old.cloneNode(false);
  old.replaceWith(main);
  document.querySelectorAll('[data-nav]').forEach((a) => a.classList.toggle('active', a.dataset.nav === (ROUTES[name] ? name : 'dashboard')));
  main.innerHTML = '<div class="skeleton" style="height:120px"></div>';
  window.scrollTo(0, 0);
  try {
    const mod = await loader();
    const res = await mod.render(main, params.map(decodeURIComponent), ctx);
    if (typeof res === 'function') cleanup = res;
  } catch (e) {
    console.error(e);
    main.innerHTML = `<div class="card empty"><div class="big">⚠️</div><p>${esc(e.message || 'Fehler')}</p><button class="btn" data-reload>Neu laden</button></div>`;
    main.querySelector('[data-reload]').addEventListener('click', () => location.reload());
  }
}

async function showAuth() {
  const mod = await import('./views/auth.js');
  mod.render(app, async (res) => {
    auth.set(res.token);
    ctx.user = res.user;
    ctx.hasProfile = res.hasProfile;
    location.hash = '#/dashboard';
    route();
  });
}

async function showOnboarding() {
  const mod = await import('./views/onboarding.js');
  mod.render(app, ctx, () => {
    ctx.hasProfile = true;
    location.hash = '#/dashboard';
    app.innerHTML = '';
    route();
  });
}

export async function logout() {
  try { await api.post('/auth/logout'); } catch { /* ignore */ }
  auth.set(null);
  ctx.user = null; offline.owner = null; prefetched = false;
  localStorage.removeItem('fc_health'); // Health-Verbindung gehört zum angemeldeten Konto
  app.innerHTML = '';
  route();
}

window.addEventListener('fc:logout', () => { ctx.user = null; app.innerHTML = ''; route(); });
window.addEventListener('hashchange', () => { if (document.querySelector('.shell') || !ctx.user) route(); });

function offlineStart() {
  app.innerHTML = '<div class="auth"><div class="card empty" style="max-width:420px;margin:15vh auto"><div class="big">📡</div><h2>Keine Verbindung</h2><p class="muted">Öffne die App einmal mit Internet, damit dein Plan für unterwegs gespeichert wird.</p><button class="btn primary" data-retry>Erneut versuchen</button></div></div>';
  app.querySelector('[data-retry]').addEventListener('click', boot);
}

async function boot() {
  try { ctx.meta = await api.get('/meta'); ctx.ai = ctx.meta.ai; } catch { ctx.meta = null; }
  if (auth.token) {
    try {
      const me = await api.get('/me');
      ctx.user = me.user; ctx.hasProfile = me.hasProfile; ctx.ai = me.ai;
    } catch (e) { if (e.status === 401) auth.set(null); else if (!ctx.user) return offlineStart(); }
  }
  route();
}

// In der nativen App liegen alle Dateien bereits im App-Paket – dort kein Service Worker
if ('serviceWorker' in navigator && location.protocol !== 'file:' && !isNative() && !API_BASE) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
boot();
