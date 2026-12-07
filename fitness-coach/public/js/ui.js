// UI-Hilfsfunktionen: sicheres HTML-Templating, Toasts, Sheets, Icons, Formatierung

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ESC[c]);

class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const raw = (s) => new Raw(String(s));

// Tagged template: Werte werden escaped, ausser raw()/html-Ergebnisse; Arrays werden verbunden
export function html(strings, ...vals) {
  let out = strings[0];
  vals.forEach((v, i) => { out += render(v) + strings[i + 1]; });
  return new Raw(out);
}
function render(v) {
  if (v == null || v === false) return '';
  if (v instanceof Raw) return v.s;
  if (Array.isArray(v)) return v.map(render).join('');
  return esc(v);
}

export function mount(el, content) {
  el.innerHTML = String(content);
  return el;
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];

// Event-Delegation: on(root, 'click', '[data-x]', handler)
export function on(root, type, sel, fn) {
  const h = (e) => {
    const t = e.target.closest(sel);
    if (t && root.contains(t)) fn(e, t);
  };
  root.addEventListener(type, h);
  return () => root.removeEventListener(type, h);
}

export function toast(msg, type = 'ok', ms = 2800) {
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.setAttribute('role', 'status');
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), ms);
}

export function sheet(title, content, { onClose, wide } = {}) {
  const bg = document.createElement('div');
  bg.className = 'sheet-bg';
  bg.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-label="${esc(title)}" ${wide ? 'style="max-width:820px"' : ''}>
    <div class="grab"></div>
    <div class="sheet-head"><h2 style="margin:0">${esc(title)}</h2><button class="icon-btn" data-close aria-label="Schliessen">${icon('x')}</button></div>
    <div class="sheet-body"></div></div>`;
  const body = bg.querySelector('.sheet-body');
  body.innerHTML = String(content);
  const close = () => { bg.remove(); document.removeEventListener('keydown', esc_); onClose?.(); };
  const esc_ = (e) => { if (e.key === 'Escape') close(); };
  bg.addEventListener('click', (e) => { if (e.target === bg || e.target.closest('[data-close]')) close(); });
  document.addEventListener('keydown', esc_);
  document.body.appendChild(bg);
  return { el: body, close, root: bg };
}

export function confirmDialog(title, text, okLabel = 'OK', danger = false) {
  return new Promise((resolve) => {
    let done = false;
    const s = sheet(title, html`<p class="muted">${text}</p><div class="row" style="margin-top:16px"><button class="btn block" data-no>Abbrechen</button><button class="btn block ${danger ? 'danger' : 'primary'}" data-yes>${okLabel}</button></div>`,
      { onClose: () => { if (!done) resolve(false); } });
    s.el.querySelector('[data-yes]').onclick = () => { done = true; s.close(); resolve(true); };
    s.el.querySelector('[data-no]').onclick = () => { done = true; s.close(); resolve(false); };
  });
}

/* ---------- Formatierung ---------- */
export const fmt = {
  n: (v, d = 0) => (v == null || Number.isNaN(Number(v)) ? '–' : Number(v).toLocaleString('de-CH', { minimumFractionDigits: d, maximumFractionDigits: d })),
  kg: (v) => (v == null ? '–' : `${fmt.n(v, Number(v) % 1 ? 1 : 0)} kg`),
  date: (iso) => new Date(iso + (iso.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('de-CH', { day: '2-digit', month: '2-digit', year: 'numeric' }),
  short: (iso) => new Date(iso + (iso.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('de-CH', { day: 'numeric', month: 'short' }),
  weekday: (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('de-CH', { weekday: 'long' }),
  dur: (sec) => { sec = Math.max(0, Math.round(sec)); const m = Math.floor(sec / 60), s = sec % 60; return `${m}:${String(s).padStart(2, '0')}`; },
  mins: (sec) => (sec >= 60 ? `${Math.round(sec / 60)} Min.` : `${sec} s`),
};
export const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function repsLabel(e) {
  const n = Array.isArray(e.sets) ? e.sets.length : e.sets;
  if (e.repsMax) return `${n} × ${e.repsMin === e.repsMax ? e.repsMax : `${e.repsMin}–${e.repsMax}`}`;
  if (e.durationS) return n > 1 ? `${n} × ${fmt.mins(e.durationS)}` : fmt.mins(e.durationS);
  return `${n} Sätze`;
}

export const LEVELS = { 1: 'Anfänger', 2: 'Fortgeschritten', 3: 'Profi' };
export const CAT_NAMES = { brust: 'Brust', ruecken: 'Rücken', schultern: 'Schultern', bizeps: 'Bizeps', trizeps: 'Trizeps', bauch: 'Bauch', beine: 'Beine', gesaess: 'Gesäss', cardio: 'Cardio', ganzkoerper: 'Ganzkörper' };
export const MEALS = { fruehstueck: 'Frühstück', mittag: 'Mittagessen', abend: 'Abendessen', snack: 'Snacks' };
export const MEAL_COLORS = {
  fruehstueck: 'linear-gradient(135deg,#3a2a12,#6b4a17)', mittag: 'linear-gradient(135deg,#12301f,#1f6b3c)',
  abend: 'linear-gradient(135deg,#1a1f3a,#2f3d7a)', snack: 'linear-gradient(135deg,#3a1630,#7a2f5f)',
};

/* ---------- Icons (Lucide-ähnlich, inline) ---------- */
const I = {
  home: '<path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  dumbbell: '<path d="M6.5 6.5v11M3.5 9v6M17.5 6.5v11M20.5 9v6M6.5 12h11"/>',
  list: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  apple: '<path d="M12 7c-1.5-2-5-2.2-6.5.5C4 10.5 5.5 16 8 19c1.2 1.4 2.4 1.6 4 .8 1.6.8 2.8.6 4-.8 2.5-3 4-8.5 2.5-11.5C17 4.8 13.5 5 12 7z"/><path d="M12 7c0-2 1-3.5 3-4"/>',
  chart: '<path d="M3 3v18h18"/><path d="m7 15 4-4 3 3 5-6"/>',
  bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4M9 14h.01M15 14h.01M2 13v3M22 13v3"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  play: '<path d="M7 4v16l13-8z" fill="currentColor"/>',
  pause: '<path d="M7 4h3v16H7zM14 4h3v16h-3z" fill="currentColor"/>',
  check: '<path d="m5 12 5 5L20 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  back: '<path d="m15 6-6 6 6 6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  barcode: '<path d="M4 6v12M7 6v12M10 6v12M14 6v12M17 6v12M20 6v12"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5"/>',
  swap: '<path d="M7 16H3l4 4M3 16l4-4M17 8h4l-4-4M21 8l-4 4M3 16h14M21 8H7"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
  fire: '<path d="M12 22c4 0 7-3 7-7 0-4-3-6-4-9-1 2-2 3-4 3 0-2 0-4-2-6-1 4-4 6-4 12 0 4 3 7 7 7z"/>',
  drop: '<path d="M12 3s-7 7.5-7 12a7 7 0 0 0 14 0c0-4.5-7-12-7-12z"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M3 4h2l2.5 11h11L21 7H6.5"/>',
  send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  scale: '<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 9a5 5 0 0 1 8 0l-3 3"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>',
  logout: '<path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 17l5-5-5-5M15 12H3"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
  sparkle: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  edit: '<path d="M4 20h4L20 8l-4-4L4 16z"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>',
  heart: '<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/>',
};
export function icon(name, cls = '') {
  return `<svg class="i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[name] || ''}</svg>`;
}
export const ic = (name, cls) => raw(icon(name, cls));

export function loading(el, n = 3) {
  el.innerHTML = Array.from({ length: n }, () => '<div class="skeleton" style="margin-bottom:14px"></div>').join('');
}

export function errorBox(el, err, retry) {
  el.innerHTML = String(html`<div class="card empty"><div class="big">⚠️</div><p>${err?.message || 'Fehler beim Laden'}</p>${retry ? raw('<button class="btn" data-retry>Erneut versuchen</button>') : ''}</div>`);
  if (retry) el.querySelector('[data-retry]').onclick = retry;
}

export function formData(form) {
  const o = {};
  for (const [k, v] of new FormData(form)) o[k] = v;
  return o;
}

export function vibrate(p = 30) { try { navigator.vibrate?.(p); } catch { /* ignore */ } }

let audioCtx;
export function beep(freq = 880, dur = 0.15) {
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    const o = audioCtx.createOscillator(), g = audioCtx.createGain();
    o.frequency.value = freq; o.connect(g); g.connect(audioCtx.destination);
    g.gain.setValueAtTime(0.18, audioCtx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + dur);
    o.start(); o.stop(audioCtx.currentTime + dur);
  } catch { /* ignore */ }
}
