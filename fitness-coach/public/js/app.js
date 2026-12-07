// App-Shell, Routing und Sitzungsverwaltung
import { api, auth } from './api.js';
import { icon, esc } from './ui.js';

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

async function route() {
  if (cleanup) { try { cleanup(); } catch { /* ignore */ } cleanup = null; }
  if (!auth.token || !ctx.user) return showAuth();
  if (!ctx.hasProfile) return showOnboarding();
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
  ctx.user = null;
  app.innerHTML = '';
  route();
}

window.addEventListener('fc:logout', () => { ctx.user = null; app.innerHTML = ''; route(); });
window.addEventListener('hashchange', () => { if (document.querySelector('.shell') || !ctx.user) route(); });

async function boot() {
  try { ctx.meta = await api.get('/meta'); ctx.ai = ctx.meta.ai; } catch { ctx.meta = null; }
  if (auth.token) {
    try {
      const me = await api.get('/me');
      ctx.user = me.user; ctx.hasProfile = me.hasProfile; ctx.ai = me.ai;
    } catch { auth.set(null); }
  }
  route();
}

if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}
boot();
