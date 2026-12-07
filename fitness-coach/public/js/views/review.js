// Wochenrückblick des KI-Coaches
import { api } from '../api.js';
import { html, mount, fmt, ic, loading, errorBox, addDays, raw } from '../ui.js';
import { ring, barChart } from '../charts.js';

const scoreColor = (s) => (s >= 65 ? 'var(--accent)' : s >= 40 ? 'var(--warn)' : 'var(--danger)');

export async function renderReview(main, week) {
  loading(main, 4);
  let r;
  try { r = await api.get(`/review${week ? `?week=${week}` : ''}`); } catch (e) { return errorBox(main, e, () => renderReview(main, week)); }
  const t = r.training, n = r.nutrition, b = r.body;
  const range = `${fmt.short(r.monday)} – ${fmt.short(r.sunday)}`;
  mount(main, html`
    <a class="btn ghost" href="#/progress" style="padding-left:0">${ic('back')} Fortschritt</a>
    <div class="page-head"><div><div class="eyebrow">Wochenrückblick${r.isCurrent ? ' · laufende Woche' : ''}</div><h1>${range}</h1></div>
      <div class="row" style="gap:6px">
        <a class="icon-btn" href="#/progress/week/${addDays(r.monday, -7)}" aria-label="Vorherige Woche" ${r.hasPrevious ? '' : raw('style="visibility:hidden"')}>${ic('back')}</a>
        <a class="icon-btn" href="#/progress/week/${addDays(r.monday, 7)}" aria-label="Nächste Woche" ${r.isCurrent ? raw('style="visibility:hidden"') : ''}>${ic('chevron')}</a>
      </div></div>

    <div class="card accent">
      <div class="row" style="gap:18px">
        ${raw(ring(r.score, 100, { size: 116, color: scoreColor(r.score), label: `<div class="num" style="font-size:1.6rem;font-weight:800">${r.score}</div>`, sub: 'Wochen-Score' }))}
        <div style="flex:1;min-width:0"><h2 style="margin:0 0 6px">${r.headline}</h2>
          <p class="small muted" style="margin:0">${r.isCurrent ? `Zwischenstand nach ${r.daysElapsed} von 7 Tagen. ` : ''}Bewertet werden Trainings, Kalorien, Eiweiss und dein Check-in${r.isCurrent ? ' – der heutige Tag zählt erst, wenn er vorbei ist' : ''}.</p></div>
      </div>
    </div>

    <div class="grid-4" style="margin-top:14px">
      <div class="card"><div class="kpi-label">Trainings</div><div class="kpi">${t.done}<small>/ ${t.planned}</small></div><div class="tiny muted">${fmt.n(t.minutes)} Min.${t.avgRating ? ` · Ø ${t.avgRating}★` : ''}</div></div>
      <div class="card"><div class="kpi-label">Volumen</div><div class="kpi">${t.volume >= 1000 ? fmt.n(t.volume / 1000, 1) : fmt.n(t.volume)}<small>${t.volume >= 1000 ? 't' : 'kg'}</small></div>
        <div class="tiny ${t.prevVolume && t.volume >= t.prevVolume ? 'delta-down' : 'muted'}">${t.prevVolume ? `${t.volume >= t.prevVolume ? '+' : ''}${fmt.n(((t.volume - t.prevVolume) / t.prevVolume) * 100)} % zur Vorwoche` : 'erste Vergleichswoche'}</div></div>
      <div class="card"><div class="kpi-label">Ø Kalorien</div><div class="kpi">${n.avgKcal != null ? fmt.n(n.avgKcal) : '–'}<small>kcal</small></div><div class="tiny muted">${n.evaluatedDays ? `Ziel ${fmt.n(n.targetKcal)} · ${n.loggedDays} von ${n.evaluatedDays} Tagen erfasst` : 'Auswertung ab morgen (heute läuft noch)'}</div></div>
      <div class="card"><div class="kpi-label">Ø Eiweiss</div><div class="kpi">${n.avgProtein != null ? fmt.n(n.avgProtein) : '–'}<small>g</small></div><div class="tiny muted">Ziel ${fmt.n(n.targetProtein)} g${n.evaluatedDays ? ` · ${n.proteinHit}× erreicht` : ''}</div></div>
    </div>

    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));margin-top:14px">
      <div class="card"><h3>✅ Das lief gut</h3>${r.good.length ? html`<ul class="bullets small">${r.good.map((x) => html`<li>${x}</li>`)}</ul>` : html`<p class="small muted">Noch nichts – leg los, ich zähle mit!</p>`}</div>
      <div class="card"><h3>📈 Da geht noch mehr</h3>${r.improve.length ? html`<ul class="bullets small">${r.improve.map((x) => html`<li>${x}</li>`)}</ul>` : html`<p class="small muted">Nichts zu bemängeln. 👏</p>`}</div>
    </div>

    <div class="card" style="margin-top:14px;border-color:rgba(34,197,94,.35)">
      <h3>${ic('sparkle')} Dein Fokus für ${r.isCurrent ? 'die restliche Woche' : 'die nächste Woche'}</h3>
      <ol class="steps small">${r.next.map((x) => html`<li>${x}</li>`)}</ol>
    </div>

    ${r.prs.length ? html`<div class="card" style="margin-top:14px"><h3>${ic('trophy')} Neue Bestleistungen</h3><div class="list">${r.prs.map((p) => html`
      <a class="list-item" href="#/exercises/${p.exerciseId}" style="color:inherit"><span style="font-size:1.2rem">🏅</span><div class="grow"><b>${p.name}</b><div class="tiny muted">geschätztes 1RM ${fmt.n(p.e1rm, 1)} kg</div></div><b class="num delta-down">+${fmt.n(p.gain, 1)} kg</b></a>`)}</div></div>` : ''}

    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));margin-top:14px">
      <div class="card"><div class="card-title"><h3>${ic('fire')} Kalorien</h3></div><div id="rk"></div></div>
      <div class="card"><div class="card-title"><h3>${ic('dumbbell')} Trainings</h3></div>
        ${t.workouts.length ? html`<div class="list">${t.workouts.map((w) => html`<div class="list-item"><div class="grow"><b>${w.title}</b><div class="tiny muted">${fmt.weekday(w.date)} · ${fmt.n(w.duration_min)} Min. · ${fmt.n(w.volume)} kg</div></div>${w.rating ? html`<span class="badge">${'★'.repeat(w.rating)}</span>` : ''}</div>`)}</div>`
          : html`<p class="small muted">Keine Trainings in dieser Woche.</p>`}
        ${b.weightNow != null ? html`<p class="small" style="margin-top:12px">⚖️ Gewicht: <b>${fmt.n(b.weightNow, 1)} kg</b>${b.weightChange != null ? ` (${b.weightChange > 0 ? '+' : ''}${fmt.n(b.weightChange, 1)} kg)` : ''}</p>` : ''}</div>
    </div>`);

  const days = Array.from({ length: 7 }, (_, i) => addDays(r.monday, i));
  const by = Object.fromEntries(n.days.map((d) => [d.date, d]));
  barChart(main.querySelector('#rk'), days.map((x) => ({ x, y: by[x]?.kcal ?? (n.today && x === n.today.date ? n.today.kcal : 0), label: fmt.weekday(x) })), { unit: 'kcal', target: n.targetKcal, height: 150 });
}
