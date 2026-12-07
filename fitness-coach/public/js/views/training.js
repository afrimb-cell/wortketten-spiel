// Mein Training: Wochenplan, Tagesdetails, Start des Live-Trainings
import { api } from '../api.js';
import { html, mount, raw, fmt, ic, toast, loading, errorBox, on, repsLabel, confirmDialog } from '../ui.js';
import { figureThumb } from '../figure.js';
import { showExercise } from './exercises.js';
import { remindersSheet } from './reminders.js';

const STATUS = {
  done: ['green', 'Erledigt'], missed: ['warn', 'Verpasst'], moved: ['info', 'Verschoben'], merged: ['info', 'Zusammengelegt'],
  skipped: ['warn', 'Entfällt'], today: ['green', 'Heute'], planned: ['', 'Geplant'],
};

export async function render(main, params, ctx) {
  if (params[0] === 'live') {
    const mod = await import('./live.js');
    return mod.render(main, Number(params[1]), ctx);
  }
  if (params[0] === 'day') return renderDay(main, Number(params[1]));
  return renderWeek(main);
}

async function renderWeek(main) {
  loading(main, 4);
  let data;
  try { data = await api.get('/plan'); } catch (e) { return errorBox(main, e, () => renderWeek(main)); }
  const { plan, schedule } = data;
  const history = await api.get('/workouts?limit=8').catch(() => []);
  mount(main, html`
    <div class="page-head"><div><div class="eyebrow">Mein Training</div><h1>${plan.split}</h1></div>
      <div class="row" style="gap:8px"><button class="icon-btn" data-cal title="In den Kalender übernehmen" aria-label="Erinnerungen und Kalender">${ic('calendar')}</button>
      <button class="icon-btn" data-regen title="Plan neu erstellen" aria-label="Plan neu erstellen">${ic('refresh')}</button></div></div>
    <p class="muted small">${plan.reason} · erstellt am ${fmt.date(plan.createdAt.slice(0, 10))}</p>
    ${schedule.adjustments.length ? html`<div class="card" style="border-color:rgba(56,189,248,.35);margin-bottom:14px"><b>${ic('sparkle')} KI-Anpassung diese Woche</b>
      <ul class="bullets small" style="margin-top:8px">${schedule.adjustments.map((a) => html`<li>${a.type === 'moved' ? `„${a.title}“ von ${a.from} auf ${a.to} verschoben` : a.type === 'merged' ? `„${a.title}“ (${a.from}) – Übungen am ${a.to} ergänzt: ${a.exercises.join(', ')}` : `„${a.title}“ (${a.from}): ${a.text}`}</li>`)}</ul></div>` : ''}
    <div class="stack">${schedule.days.map((d) => dayCard(d))}</div>
    <h2 style="margin-top:26px">Letzte Trainings</h2>
    ${history.length ? html`<div class="card"><div class="list">${history.map((w) => html`<div class="list-item" data-workout="${w.id}" style="cursor:pointer"><div class="grow"><b>${w.title}</b><div class="tiny muted">${fmt.date(w.date)} · ${fmt.n(w.duration_min)} Min. · ${fmt.n(w.volume)} kg Volumen</div></div>${w.rating ? html`<span class="badge">${'★'.repeat(w.rating)}</span>` : ''}${ic('chevron')}</div>`)}</div></div>`
      : html`<div class="card empty"><div class="big">🏁</div><p>Noch kein Training absolviert. Starte deine erste Einheit!</p></div>`}`);

  on(main, 'click', '[data-regen]', async () => {
    if (!(await confirmDialog('Plan neu erstellen?', 'Die KI erstellt einen neuen Plan mit frischen Übungen auf Basis deines aktuellen Profils. Dein Trainingsverlauf bleibt erhalten.', 'Neu erstellen'))) return;
    await api.post('/plan/regenerate', { reason: 'Auf Wunsch neu erstellt' });
    toast('Neuer Trainingsplan erstellt');
    renderWeek(main);
  });
  on(main, 'click', '[data-cal]', remindersSheet);
  on(main, 'click', '[data-workout]', (e, el) => workoutSheet(el.dataset.workout, () => renderWeek(main)));
}

function dayCard(d) {
  const moved = d.moved;
  const isTraining = d.type !== 'rest';
  const st = STATUS[moved ? 'planned' : d.status];
  return html`<a class="card click day-card ${isTraining ? d.type : moved ? 'training' : ''}" href="#/training/day/${d.dow}" style="color:inherit">
    <div class="dow">${d.dayName.slice(0, 2)}</div>
    <div style="flex:1;min-width:0">
      <div class="row" style="gap:8px"><b class="ellipsis">${moved ? moved.title : d.title}</b>${st && (isTraining || moved) ? html`<span class="badge ${st[0]}">${moved ? 'Nachgeholt' : st[1]}</span>` : ''}</div>
      <div class="tiny muted">${isTraining ? `${d.exercises.length} Übungen · ca. ${d.estMinutes} Min. · ${d.focusNames.join(', ')}` : moved ? `Verschoben vom ${['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'][moved.fromDow]}` : d.note || 'Erholung'}</div>
    </div>${ic('chevron')}</a>`;
}

async function renderDay(main, dow) {
  loading(main, 3);
  let data;
  try { data = await api.get(`/workout/prepare?dow=${dow}`); } catch (e) {
    if (e.status === 400) {
      mount(main, html`<a class="btn ghost" href="#/training">${ic('back')} Zurück</a><div class="card empty" style="margin-top:12px"><div class="big">😌</div><h2>Ruhetag</h2><p class="muted">Gönn deinem Körper Erholung: Spaziergang, Mobility oder einfach entspannen.</p></div>`);
      return;
    }
    return errorBox(main, e, () => renderDay(main, dow));
  }
  const d = data.day;
  mount(main, html`
    <a class="btn ghost" href="#/training" style="padding-left:0">${ic('back')} Wochenplan</a>
    <div class="page-head"><div><div class="eyebrow">${d.dayName}${d.movedFrom ? ` (verschoben vom ${d.movedFrom})` : ''}</div><h1>${d.title}</h1></div></div>
    <div class="row wrap" style="margin-bottom:14px">${d.focusNames.map((f) => html`<span class="chip static">${f}</span>`)}<span class="chip static">${ic('timer')} ca. ${d.estMinutes} Min.</span></div>
    <a class="btn primary lg block" href="#/training/live/${dow}">${ic('play')} Training starten</a>

    <h3 style="margin-top:22px">🔥 Aufwärmen (${Math.round(d.warmup.reduce((a, w) => a + w.duration, 0) / 60)} Min.)</h3>
    <div class="card"><div class="list">${d.warmup.map((w) => html`<div class="list-item"><div class="mini" style="width:56px;height:42px;border-radius:8px;overflow:hidden;background:#141816">${raw(figureThumb(w.anim))}</div><div class="grow"><b>${w.name}</b><div class="tiny muted">${w.text}</div></div><span class="badge">${fmt.mins(w.duration)}</span></div>`)}</div></div>

    <h3 style="margin-top:22px">🏋️ Hauptteil</h3>
    <div class="card"><div class="list">${d.exercises.map((e) => html`<div class="ex-row" data-ex="${e.exerciseId}">
      <div class="mini">${raw(figureThumb(e.anim, e.prop))}</div>
      <div style="flex:1;min-width:0"><b>${e.name}</b>${e.merged ? html` <span class="badge info">nachgeholt</span>` : ''}
        <div class="tiny muted">${repsLabel(e)}${e.suggestion?.weight ? ` · ${fmt.kg(e.suggestion.weight)}` : ''}${e.rest ? ` · Pause ${fmt.mins(e.rest)}` : ''}</div>
        ${e.suggestion?.message ? html`<div class="tiny" style="color:var(--accent);margin-top:2px">${e.suggestion.message}</div>` : ''}
        ${e.notes ? html`<div class="tiny muted">${e.notes}</div>` : ''}</div>${ic('chevron')}</div>`)}</div></div>

    <h3 style="margin-top:22px">🧘 Dehnen & Cool-down</h3>
    <div class="card"><div class="list">${d.cooldown.map((w) => html`<div class="list-item"><div class="mini" style="width:56px;height:42px;border-radius:8px;overflow:hidden;background:#141816">${raw(figureThumb(w.anim))}</div><div class="grow"><b>${w.name}</b><div class="tiny muted">${w.text}</div></div><span class="badge">${fmt.mins(w.duration)}</span></div>`)}</div></div>`);
  on(main, 'click', '[data-ex]', (e, el) => showExercise(el.dataset.ex, { onSwap: () => renderDay(main, dow) }));
}

async function workoutSheet(id, after) {
  const { sheet } = await import('../ui.js');
  const w = await api.get(`/workouts/${id}`);
  const groups = {};
  for (const s of w.sets) (groups[s.exercise_id] ||= { name: s.name, sets: [] }).sets.push(s);
  const s = sheet(w.title, html`<p class="muted small">${fmt.date(w.date)} · ${fmt.n(w.duration_min)} Min. · ${fmt.n(w.volume)} kg Volumen</p>
    ${Object.values(groups).map((g) => html`<div class="card flat" style="margin-bottom:10px"><b>${g.name}</b><div class="small muted" style="margin-top:4px">${g.sets.map((x) => (x.duration_s ? fmt.mins(x.duration_s) : `${x.weight ? fmt.kg(x.weight) + ' × ' : ''}${x.reps} Wdh.`)).join(' · ')}</div></div>`)}
    ${w.notes ? html`<p class="small">📝 ${w.notes}</p>` : ''}
    <button class="btn danger block" data-del style="margin-top:10px">${ic('trash')} Training löschen</button>`);
  s.el.querySelector('[data-del]').onclick = async () => {
    if (!(await confirmDialog('Training löschen?', 'Alle Sätze dieser Einheit werden entfernt.', 'Löschen', true))) return;
    await api.del(`/workouts/${id}`);
    s.close(); toast('Training gelöscht'); after?.();
  };
}
