// Dashboard: Tagesübersicht
import { api, offline } from '../api.js';
import { html, mount, raw, fmt, ic, toast, loading, errorBox, on } from '../ui.js';
import { ring, macroBlock, lineChart } from '../charts.js';
import { insightCard, applyInsight } from './insights.js';
import { checkinSheet } from './progress.js';
import { healthSheet } from './health.js';
import { isNative, healthName } from '../native.js';

const ST_ICON = { done: '✓', missed: '!', moved: '→', merged: '↗', skipped: '–', rest: '·', planned: '', today: '', 'moved-here': '↺' };

// Nach einem Health-Sync im Hintergrund das sichtbare Dashboard aktualisieren
let current = null;
window.addEventListener('fc:health-synced', () => { if (current?.isConnected && !document.querySelector('.sheet-bg')) render(current); });

export async function render(main) {
  loading(main, 4);
  let d;
  try { d = await api.get('/dashboard'); } catch (e) { return errorBox(main, e, () => render(main)); }
  const t = d.targets, n = d.today.nutrition;
  const hour = new Date().getHours();
  const greet = hour < 11 ? 'Guten Morgen' : hour < 17 ? 'Hallo' : 'Guten Abend';
  const day = d.today.day;
  const trainingToday = day && (day.type !== 'rest' || day.moved);
  const kcalLeft = Math.round(t.kcal - n.kcal);
  // Offline gespeichertes Training von heute zählt schon als erledigt
  const queuedToday = offline.outbox().some((x) => x.owner === offline.owner && x.body.date === d.today.date);
  if (queuedToday) d.today.workoutDone = true;
  const weightDelta = d.currentWeight != null && d.startWeight != null ? d.currentWeight - d.startWeight : 0;

  mount(main, html`
    <div class="page-head"><div><div class="eyebrow">${fmt.weekday(d.today.date)}, ${fmt.short(d.today.date)}</div><h1>${greet}, ${d.user.name} 👋</h1></div></div>
    ${d.lastWeek ? html`<a class="card click row" href="#/progress/week/${d.lastWeek.monday}" style="color:inherit;margin-bottom:14px;gap:14px;border-color:rgba(34,197,94,.35)">
      <div class="num" style="font-size:1.5rem;font-weight:800;color:var(--accent);min-width:44px;text-align:center">${d.lastWeek.score}</div>
      <div class="grow"><b>Dein Wochenrückblick ist da</b><div class="tiny muted">${d.lastWeek.headline} · Score der letzten Woche</div></div>${ic('chevron')}</a>` : ''}
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))">
      <div class="card ${trainingToday && !d.today.workoutDone ? 'accent' : ''}">
        <div class="card-title"><h3>${ic('dumbbell')} Heute</h3>${d.today.workoutDone ? raw(`<span class="badge green">${queuedToday ? 'Erledigt · wird synchronisiert' : 'Erledigt ✓'}</span>`) : ''}</div>
        ${trainingToday ? html`
          <h2 style="margin-bottom:4px">${day.moved ? day.moved.title : day.title}</h2>
          <p class="muted small">${day.moved ? html`Verschoben vom ${['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'][day.moved.fromDow]} · ` : ''}${day.exercises ? `${day.exercises.length} Übungen · ca. ${day.estMinutes} Min.` : ''}</p>
          ${d.today.workoutDone ? html`<p class="small">Stark! Dein Training für heute ist abgeschlossen. Erholung ist jetzt angesagt.</p>`
            : html`<div class="row" style="margin-top:12px"><a class="btn primary lg" style="flex:1" href="#/training/live/${day.dow}">${ic('play')} Training starten</a><a class="btn lg" href="#/training/day/${day.dow}">Details</a></div>`}`
          : html`<h2 style="margin-bottom:4px">Ruhetag 😌</h2><p class="muted small">${day?.note || 'Erholung ist Teil des Fortschritts.'}</p>`}
      </div>

      <div class="card">
        <div class="card-title"><h3>${ic('fire')} Kalorien</h3><a class="small" href="#/nutrition/diary">Eintragen ›</a></div>
        <div class="row" style="gap:18px">
          ${raw(ring(n.kcal, t.kcal, { size: 116, label: `<div class="num" style="font-size:1.35rem;font-weight:800">${fmt.n(Math.abs(kcalLeft))}</div>`, sub: kcalLeft >= 0 ? 'übrig' : 'zu viel' }))}
          <div style="flex:1" class="small">
            <div class="row between"><span class="muted">Ziel</span><b class="num">${fmt.n(t.kcal)}</b></div>
            <div class="row between"><span class="muted">Gegessen</span><b class="num">${fmt.n(n.kcal)}</b></div>
            <div class="row between"><span class="muted">Übrig</span><b class="num">${fmt.n(kcalLeft)}</b></div>
          </div>
        </div>
        <div style="margin-top:14px">${raw(macroBlock(n, t))}</div>
      </div>

      <div class="card">
        <div class="card-title"><h3>${ic('drop')} Wasser</h3><span class="muted small num" id="waterLabel">${fmt.n(d.today.water / 1000, 1)} / ${fmt.n(t.water / 1000, 1)} l</span></div>
        <div class="water-glasses" id="glasses">${Array.from({ length: Math.ceil(t.water / 250) }, (_, i) => raw(`<i class="${i < Math.round(d.today.water / 250) ? 'full' : ''}"></i>`))}</div>
        <div class="row" style="margin-top:12px"><button class="btn sm" data-water="-250">${ic('minus')}</button><button class="btn sm primary" data-water="250">+ 250 ml</button><button class="btn sm" data-water="500">+ 500 ml</button></div>
      </div>

      <div class="card">
        <div class="card-title"><h3>${ic('scale')} Gewicht</h3><button class="btn sm" data-checkin>${d.checkinDue ? 'Wöchentlicher Check-in' : 'Eintragen'}</button></div>
        <div class="row" style="gap:16px;align-items:flex-end">
          <div class="kpi">${fmt.n(d.currentWeight, 1)}<small>kg</small></div>
          <div class="small ${weightDelta <= 0 ? 'delta-down' : 'delta-up'}">${weightDelta > 0 ? '+' : ''}${fmt.n(weightDelta, 1)} kg seit Start</div>
          ${d.profile.target_weight ? html`<div class="small muted">Ziel ${fmt.n(d.profile.target_weight, 1)} kg</div>` : ''}
        </div>
        <div id="wchart" style="margin-top:8px"></div>
      </div>
    </div>

    ${d.health ? html`<div class="card click" data-health-card style="margin-top:14px">
      <div class="card-title"><h3>${ic('heart')} Aktivität</h3><span class="tiny muted">${isNative() ? healthName() : 'aus Apple Health / Health Connect'}</span></div>
      <div class="grid-4">
        <div><div class="kpi-label">Schritte</div><div class="kpi">${d.health.today?.steps != null ? fmt.n(d.health.today.steps) : '–'}</div></div>
        <div><div class="kpi-label">Aktiv</div><div class="kpi">${d.health.today?.active_kcal ?? '–'}<small>kcal</small></div></div>
        <div><div class="kpi-label">Schlaf</div><div class="kpi">${d.health.today?.sleep_hours != null ? fmt.n(d.health.today.sleep_hours, 1) : '–'}<small>h</small></div></div>
        <div><div class="kpi-label">Ruhepuls</div><div class="kpi">${d.health.today?.resting_hr ?? '–'}</div></div>
      </div>
      ${d.health.activities.length ? html`<div class="small muted" style="margin-top:10px">${d.health.activities.map((a) => `${a.name} ${a.duration_min} Min.${a.kcal ? ` · ${a.kcal} kcal` : ''}`).join(' · ')}</div>` : ''}
    </div>` : isNative() ? html`<div class="card click" data-health-card style="margin-top:14px">
      <div class="card-title"><h3>${ic('heart')} ${healthName()} verbinden</h3>${ic('chevron')}</div>
      <p class="small muted" style="margin:0">Schritte, Schlaf, Gewicht und Workouts deiner Uhr automatisch übernehmen.</p></div>` : ''}

    <div class="card" style="margin-top:14px">
      <div class="card-title"><h3>${ic('calendar')} Deine Woche</h3><a class="small" href="#/training">Plan ›</a></div>
      <div class="week">${d.week.map((w) => html`<a class="d ${w.dow === new Date().getDay() - 1 || (new Date().getDay() === 0 && w.dow === 6) ? 'today' : ''}" href="#/training/day/${w.dow}" title="${w.title}">
        <b>${w.dayName.slice(0, 2)}</b><div class="st ${w.type === 'rest' && w.status === 'rest' ? 'rest' : w.status}">${ST_ICON[w.status] ?? ''}</div></a>`)}</div>
    </div>

    <div class="grid-3" style="margin-top:14px">
      <div class="card"><div class="kpi-label">Trainings (30 Tage)</div><div class="kpi">${d.stats.workouts30}</div></div>
      <div class="card"><div class="kpi-label">Trainingszeit</div><div class="kpi">${fmt.n(d.stats.minutes30 / 60, 1)}<small>h</small></div></div>
      <div class="card"><div class="kpi-label">Wochen-Serie</div><div class="kpi">${d.stats.streak}<small>🔥</small></div></div>
    </div>

    <div class="card" style="margin-top:14px">
      <div class="card-title"><h3>${ic('sparkle')} KI-Coach</h3><a class="small" href="#/coach">Chat ›</a></div>
      <p style="margin-bottom:12px">💡 ${d.tip}</p>
      <div class="stack" id="insights">${d.insights.map((i) => insightCard(i))}</div>
    </div>`);

  const ws = d.weights.map((w) => ({ x: w.date, y: w.weight }));
  if (ws.length >= 2) lineChart(main.querySelector('#wchart'), ws, { unit: 'kg', height: 130, target: d.profile.target_weight || null });
  else main.querySelector('#wchart').innerHTML = '<p class="tiny muted">Trage dein Gewicht wöchentlich ein, um den Verlauf zu sehen.</p>';

  on(main, 'click', '[data-water]', async (e, b) => {
    try {
      const ml = Number(b.dataset.water);
      const r = await api.post('/water', { ml });
      if (r.queued) r.water = Math.max(0, d.today.water + ml); // offline: lokal weiterzählen
      d.today.water = r.water;
      main.querySelector('#glasses').innerHTML = Array.from({ length: Math.ceil(t.water / 250) }, (_, i) => `<i class="${i < Math.round(r.water / 250) ? 'full' : ''}"></i>`).join('');
      main.querySelector("#waterLabel").textContent = `${fmt.n(r.water / 1000, 1)} / ${fmt.n(t.water / 1000, 1)} l`;
      if (r.water >= t.water && Number(b.dataset.water) > 0) toast('💧 Tagesziel erreicht!');
    } catch (err) { toast(err.message, 'err'); }
  });
  on(main, 'click', '[data-checkin]', () => checkinSheet(() => render(main)));
  on(main, 'click', '[data-health-card]', () => healthSheet());
  current = main;
  on(main, 'click', '[data-insight-apply]', (e, b) => applyInsight(b.dataset.insightApply, () => render(main)));
  on(main, 'click', '[data-insight-dismiss]', async (e, b) => { await api.post(`/insights/${b.dataset.insightDismiss}/dismiss`); b.closest('.insight').remove(); });
}
