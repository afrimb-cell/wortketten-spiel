// Fragebogen beim ersten Start
import { api } from '../api.js';
import { html, mount, raw, fmt, toast } from '../ui.js';
import { STEPS, bindForm, missing, GOAL_OPTS } from './profileForm.js';

export function render(appRoot, ctx, done) {
  // Eigener Container, damit Event-Listener nach dem Onboarding verschwinden
  appRoot.innerHTML = '';
  const root = document.createElement('div');
  appRoot.appendChild(root);
  const p = { name: ctx.user?.name || '', sex: null, diet: 'normal', job_activity: null, equipment: [], injuries: [], allergies: [], dislikes: [], training_days: [] };
  let i = 0;
  let result = null;

  const draw = () => {
    if (result) return drawResult();
    const step = STEPS[i];
    const miss = missing(step, p);
    mount(root, html`<div class="onb">
      <div class="row between"><div class="eyebrow">Schritt ${i + 1} von ${STEPS.length}</div><div class="logo-dot" style="width:28px;height:28px;font-size:.8rem">F</div></div>
      <div class="onb-progress"><i style="width:${((i + 1) / STEPS.length) * 100}%"></i></div>
      <h1>${step.title}</h1>
      <p class="muted" style="margin-bottom:22px">${step.sub}</p>
      <div id="stepBody">${step.render(p, ctx.meta)}</div>
      <div class="error-msg" id="err"></div>
      <div class="onb-foot"><div class="inner">
        ${i > 0 ? raw('<button class="btn lg" data-back>Zurück</button>') : ''}
        <button class="btn primary lg block" data-next ${miss.length ? 'aria-disabled="true"' : ''}>${i === STEPS.length - 1 ? 'Plan erstellen' : 'Weiter'}</button>
      </div></div></div>`);
  };

  const drawResult = () => {
    const t = result.targets;
    const goal = GOAL_OPTS.find((g) => g[0] === p.goal);
    mount(root, html`<div class="onb">
      <div style="text-align:center;padding:30px 0 10px"><div style="font-size:3rem">🎉</div>
      <h1>Dein Plan ist bereit, ${p.name || 'Champion'}!</h1>
      <p class="muted">Ziel: ${goal?.[2]}. Alles wurde individuell für dich berechnet.</p></div>
      <div class="grid-2">
        <div class="card"><div class="kpi-label">Kalorienziel</div><div class="kpi">${fmt.n(t.kcal)}<small>kcal</small></div><div class="tiny muted">Gesamtumsatz ca. ${fmt.n(t.tdee)} kcal</div></div>
        <div class="card"><div class="kpi-label">Eiweiss</div><div class="kpi">${t.protein}<small>g</small></div><div class="tiny muted">KH ${t.carbs} g · Fett ${t.fat} g</div></div>
        <div class="card"><div class="kpi-label">Training</div><div class="kpi">${p.days_per_week}×<small>pro Woche</small></div><div class="tiny muted">à ${p.session_minutes} Minuten</div></div>
        <div class="card"><div class="kpi-label">Wasser</div><div class="kpi">${fmt.n(t.water / 1000, 1)}<small>Liter</small></div><div class="tiny muted">pro Tag</div></div>
      </div>
      <div class="onb-foot"><div class="inner"><button class="btn primary lg block" data-finish>Zum Dashboard</button></div></div></div>`);
    root.querySelector('[data-finish]').onclick = done;
  };

  bindForm(root, p, () => { const y = window.scrollY; draw(); window.scrollTo(0, y); });
  root.addEventListener('click', async (e) => {
    if (e.target.closest('[data-back]')) { i--; draw(); window.scrollTo(0, 0); return; }
    if (!e.target.closest('[data-next]')) return;
    const step = STEPS[i];
    const miss = missing(step, p);
    if (step.id === 'zeit' && p.training_days?.length && p.training_days.length !== p.days_per_week) {
      root.querySelector('#err').textContent = `Bitte genau ${p.days_per_week} Trainingstage wählen – oder keine, dann plane ich sie für dich.`;
      return;
    }
    if (miss.length) { root.querySelector('#err').textContent = 'Bitte beantworte alle Fragen auf dieser Seite.'; return; }
    if (i < STEPS.length - 1) { i++; draw(); window.scrollTo(0, 0); return; }
    const btn = e.target.closest('[data-next]');
    btn.disabled = true; btn.textContent = 'Dein Plan wird erstellt …';
    try {
      result = await api.put('/profile', { ...p, training_days: p.training_days?.length ? p.training_days : null });
      draw();
    } catch (err) {
      toast(err.message, 'err');
      btn.disabled = false; btn.textContent = 'Plan erstellen';
    }
  });
  draw();
}
