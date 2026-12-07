// Gemeinsame Fragebogen-Abschnitte (Onboarding & Profil bearbeiten)
import { html, raw } from '../ui.js';

export const GOAL_OPTS = [
  ['muskelaufbau', '💪', 'Muskelaufbau', 'Mehr Muskelmasse und eine athletische Figur'],
  ['abnehmen', '🔥', 'Körperfett reduzieren', 'Abnehmen und dabei Muskeln erhalten'],
  ['rekomposition', '⚖️', 'Muskeln aufbauen & Fett verlieren', 'Gleichzeitig straffer und stärker werden'],
  ['kraft', '🏋️', 'Kraft steigern', 'Schwerere Gewichte bewegen'],
  ['fitness', '🏃', 'Fitter & ausdauernder', 'Kondition und Leistungsfähigkeit verbessern'],
  ['gesundheit', '❤️', 'Gesundheit & Wohlbefinden', 'Beweglich, gesund und aktiv bleiben'],
];
export const LEVEL_OPTS = [
  [1, '🌱', 'Anfänger', 'Weniger als 6 Monate regelmässiges Training'],
  [2, '⚡', 'Fortgeschritten', '6 Monate bis 2 Jahre Trainingserfahrung'],
  [3, '🏆', 'Profi', 'Mehr als 2 Jahre strukturiertes Training'],
];
export const JOB_OPTS = [
  ['sitzend', '💻', 'Überwiegend sitzend', 'Büro, Homeoffice, Fahrer'],
  ['gemischt', '🚶', 'Gemischt', 'Sitzen und Gehen im Wechsel'],
  ['stehend', '🧍', 'Überwiegend stehend/gehend', 'Verkauf, Pflege, Gastronomie'],
  ['koerperlich', '🔧', 'Körperlich aktiv', 'Handwerk, Lager, Gartenbau'],
  ['schwer', '⛏️', 'Schwere körperliche Arbeit', 'Bau, Landwirtschaft'],
];
export const DIET_OPTS = [
  ['normal', '🍗', 'Normal (Mischkost)', 'Fleisch, Fisch und vegetarisch'],
  ['pescetarisch', '🐟', 'Pescetarisch', 'Kein Fleisch, aber Fisch'],
  ['vegetarisch', '🥦', 'Vegetarisch', 'Kein Fleisch und Fisch'],
  ['vegan', '🌱', 'Vegan', 'Rein pflanzlich'],
];
export const DAY_SHORT = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

const options = (key, opts, val) => html`<div class="options">${opts.map(([v, ic, t, d]) => html`
  <div class="option ${String(val) === String(v) ? 'on' : ''}" role="radio" aria-checked="${String(val) === String(v)}" tabindex="0" data-set="${key}" data-val="${v}">
    <div class="ic">${ic}</div><div><b>${t}</b><small>${d}</small></div></div>`)}</div>`;
const chips = (key, opts, vals, multi = true) => html`<div class="chips">${opts.map(([v, t]) => html`
  <button type="button" class="chip ${(multi ? (vals || []).includes(v) : String(vals) === String(v)) ? 'on' : ''}" data-${multi ? 'toggle' : 'set'}="${key}" data-val="${v}">${t}</button>`)}</div>`;
const num = (key, label, val, unit, extra = '') => html`<label class="field"><span>${label}</span><div class="input-unit"><input type="number" inputmode="decimal" step="any" data-bind="${key}" value="${val ?? ''}" ${raw(extra)}><em>${unit}</em></div></label>`;

export const STEPS = [
  { id: 'basis', title: 'Erzähl mir von dir', sub: 'Damit ich deinen Plan individuell erstellen kann.', required: ['age', 'sex'],
    render: (p) => html`
      <label class="field"><span>Vorname</span><input data-bind="name" value="${p.name || ''}" maxlength="60"></label>
      ${num('age', 'Alter', p.age, 'Jahre', 'min="14" max="100"')}
      <label class="field"><span>Geschlecht</span></label>${chips('sex', [['m', 'Männlich'], ['w', 'Weiblich'], ['d', 'Divers']], p.sex, false)}` },
  { id: 'koerper', title: 'Deine Körperdaten', sub: 'Grundlage für Kalorienbedarf und Trainingsgewichte.', required: ['height', 'weight'],
    render: (p) => html`
      ${num('height', 'Körpergrösse', p.height, 'cm', 'min="120" max="230"')}
      ${num('weight', 'Aktuelles Gewicht', p.weight, 'kg', 'min="30" max="300"')}
      ${num('target_weight', 'Wunschgewicht', p.target_weight, 'kg', 'min="30" max="300"')}
      ${num('bodyFat', 'Körperfettanteil (optional)', p.bodyFat, '%', 'min="3" max="60"')}
      <p class="tiny muted">Tipp: Den Körperfettanteil kannst du mit einer Körperfettwaage messen. Ohne Angabe schätzen wir anhand deiner Daten.</p>` },
  { id: 'ziel', title: 'Was ist dein Hauptziel?', sub: 'Dein Plan und deine Ernährung werden darauf ausgerichtet.', required: ['goal'], render: (p) => options('goal', GOAL_OPTS, p.goal) },
  { id: 'level', title: 'Wie fit bist du?', sub: 'Bestimmt Übungsauswahl, Volumen und Startgewichte.', required: ['level'], render: (p) => options('level', LEVEL_OPTS, p.level) },
  { id: 'alltag', title: 'Beruf & Alltag', sub: 'Deine Alltagsbewegung beeinflusst deinen Kalorienbedarf.', required: ['job_activity'],
    render: (p) => html`
      <label class="field"><span>Beruf</span><input data-bind="job" value="${p.job || ''}" placeholder="z. B. Kaufmann, Pflegefachfrau" maxlength="80"></label>
      <label class="field"><span>Wie bewegst du dich im Alltag?</span></label>${options('job_activity', JOB_OPTS, p.job_activity)}
      <div style="margin-top:14px">${num('daily_steps', 'Durchschnittliche Schritte pro Tag (optional)', p.daily_steps, 'Schritte')}</div>` },
  { id: 'zeit', title: 'Wie viel Zeit hast du?', sub: 'Ich plane Trainings- und Ruhetage passend dazu.', required: ['days_per_week', 'session_minutes'],
    render: (p) => html`
      <label class="field"><span>Trainingstage pro Woche</span></label>${chips('days_per_week', [2, 3, 4, 5, 6].map((d) => [d, `${d}×`]), p.days_per_week, false)}
      <label class="field" style="margin-top:18px"><span>Dauer einer Einheit</span></label>${chips('session_minutes', [30, 45, 60, 75, 90].map((d) => [d, `${d} Min.`]), p.session_minutes, false)}
      <label class="field" style="margin-top:18px"><span>Bevorzugte Trainingstage (optional – genau ${p.days_per_week || 'x'} wählen)</span></label>
      ${chips('training_days', DAY_SHORT.map((d, i) => [i, d]), p.training_days || [])}` },
  { id: 'ort', title: 'Wo trainierst du?', sub: 'Ich wähle nur Übungen, die du auch ausführen kannst.', required: ['location'],
    render: (p, meta) => html`
      ${options('location', [['gym', '🏢', 'Fitnessstudio', 'Zugang zu allen Geräten'], ['home', '🏠', 'Zuhause / draussen', 'Mit deinen eigenen Geräten']], p.location)}
      ${p.location === 'home' ? html`<label class="field" style="margin-top:18px"><span>Vorhandene Trainingsgeräte</span></label>
        ${chips('equipment', (meta?.equipment || []).map((e) => [e.id, e.name]), p.equipment || [])}
        <p class="tiny muted" style="margin-top:8px">Keine Geräte? Kein Problem – es gibt viele Körpergewichtsübungen.</p>` : ''}` },
  { id: 'verletzungen', title: 'Verletzungen oder Einschränkungen?', sub: 'Belastende Übungen für diese Bereiche werden automatisch ersetzt.', required: [],
    render: (p, meta) => html`
      ${chips('injuries', (meta?.injuries || []).map((i) => [i.id, i.name]), p.injuries || [])}
      <label class="field" style="margin-top:18px"><span>Weitere Hinweise (optional)</span><textarea data-bind="injury_notes" maxlength="300" placeholder="z. B. Bandscheibenvorfall 2022, Knie-OP links">${p.injury_notes || ''}</textarea></label>
      <p class="tiny muted">Wichtig: Bei akuten Schmerzen oder Erkrankungen bitte vor dem Training ärztlich abklären lassen.</p>` },
  { id: 'ernaehrung', title: 'Ernährung', sub: 'Für deinen persönlichen Ernährungsplan mit Schweizer Lebensmitteln.', required: ['diet'],
    render: (p, meta) => html`
      ${options('diet', DIET_OPTS, p.diet)}
      <label class="field" style="margin-top:18px"><span>Allergien & Unverträglichkeiten</span></label>
      ${chips('allergies', (meta?.allergens || []).map((a) => [a.id, a.name]), p.allergies || [])}
      <label class="field" style="margin-top:18px"><span>Lebensmittel, die du nicht magst (optional, mit Komma getrennt)</span>
        <input data-bind="dislikes_text" value="${(p.dislikes || []).join(', ')}" placeholder="z. B. Pilze, Lachs"></label>` },
];

export function bindForm(root, p, rerender) {
  root.addEventListener('input', (e) => {
    const k = e.target.dataset.bind;
    if (!k) return;
    if (k === 'dislikes_text') p.dislikes = e.target.value.split(',').map((s) => s.trim()).filter(Boolean);
    else p[k] = e.target.type === 'number' ? (e.target.value === '' ? null : Number(e.target.value)) : e.target.value;
  });
  root.addEventListener('click', (e) => {
    const s = e.target.closest('[data-set]');
    if (s) {
      const v = s.dataset.val;
      p[s.dataset.set] = /^\d+$/.test(v) ? Number(v) : v;
      if (s.dataset.set === 'days_per_week' && p.training_days && p.training_days.length !== p[s.dataset.set]) p.training_days = [];
      rerender();
      return;
    }
    const t = e.target.closest('[data-toggle]');
    if (t) {
      const k = t.dataset.toggle;
      const v = /^\d+$/.test(t.dataset.val) ? Number(t.dataset.val) : t.dataset.val;
      const arr = new Set(p[k] || []);
      arr.has(v) ? arr.delete(v) : arr.add(v);
      p[k] = [...arr];
      rerender();
    }
  });
  root.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.option')) { e.preventDefault(); e.target.click(); }
  });
}

export function missing(step, p) {
  return step.required.filter((k) => p[k] == null || p[k] === '');
}
