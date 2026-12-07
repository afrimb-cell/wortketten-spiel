// Fortschritt: Gewicht, Körpermasse, Ernährung, Training, Kraft, Ziele, Check-ins
import { api } from '../api.js';
import { html, mount, raw, fmt, ic, toast, loading, errorBox, on, sheet, today, addDays, confirmDialog } from '../ui.js';
import { lineChart, barChart } from '../charts.js';
import { renderReview } from './review.js';

const METRICS = {
  weight: { label: 'Gewicht', unit: 'kg' },
  body_fat: { label: 'Körperfett', unit: '%' },
  waist: { label: 'Taille', unit: 'cm' },
  lean: { label: 'Magermasse', unit: 'kg' },
  chest: { label: 'Brust', unit: 'cm' },
  arm: { label: 'Oberarm', unit: 'cm' },
  hip: { label: 'Hüfte', unit: 'cm' },
  thigh: { label: 'Oberschenkel', unit: 'cm' },
};
let metric = 'weight';

export async function render(main, params = []) {
  if (params[0] === 'week') return renderReview(main, params[1]);
  loading(main, 4);
  let d;
  try { d = await api.get('/progress'); } catch (e) { return errorBox(main, e, () => render(main)); }
  const cks = d.checkins;
  const weights = cks.filter((c) => c.weight);
  const first = weights[0], last = weights.at(-1);
  const delta = first && last ? last.weight - first.weight : 0;
  const lastBf = [...cks].reverse().find((c) => c.body_fat);
  const lastWaist = [...cks].reverse().find((c) => c.waist);
  const firstWaist = cks.find((c) => c.waist);
  const t = d.targets || {};

  // Ernährung: letzte 14 Tage, leere Tage als 0 nur wenn gar nichts erfasst → ausgelassen
  const nut = d.nutrition.slice(-14);
  const avg = (arr, k) => (arr.length ? arr.reduce((a, x) => a + x[k], 0) / arr.length : 0);
  const weekly = d.weekly.slice(-8);
  const toGoal = last && d.profile.target_weight ? last.weight - d.profile.target_weight : null;

  mount(main, html`
    <div class="page-head"><div><div class="eyebrow">Fortschritt</div><h1>Deine Entwicklung</h1></div>
      <button class="btn primary" data-checkin style="white-space:nowrap">${ic('plus')} Check-in</button></div>

    <a class="card click row" href="#/progress/week" style="color:inherit;margin-bottom:14px;gap:12px"><span style="font-size:1.6rem">📋</span>
      <div class="grow"><b>Wochenrückblick</b><div class="tiny muted">Score, Bestleistungen und dein Fokus für die nächsten Tage</div></div>${ic('chevron')}</a>

    <div class="grid-4">
      <div class="card"><div class="kpi-label">Gewicht</div><div class="kpi">${last ? fmt.n(last.weight, 1) : '–'}<small>kg</small></div>
        <div class="tiny ${delta <= 0 ? 'delta-down' : 'delta-up'}">${delta > 0 ? '+' : ''}${fmt.n(delta, 1)} kg seit Start</div></div>
      <div class="card"><div class="kpi-label">Bis zum Ziel</div><div class="kpi">${toGoal != null ? fmt.n(Math.abs(toGoal), 1) : '–'}<small>kg</small></div>
        <div class="tiny muted">${d.profile.target_weight ? `Ziel ${fmt.n(d.profile.target_weight, 1)} kg` : 'Kein Wunschgewicht'}</div></div>
      <div class="card"><div class="kpi-label">Körperfett</div><div class="kpi">${lastBf ? fmt.n(lastBf.body_fat, 1) : '–'}<small>%</small></div>
        <div class="tiny muted">${lastBf ? fmt.date(lastBf.date) : 'optional erfassen'}</div></div>
      <div class="card"><div class="kpi-label">Taille</div><div class="kpi">${lastWaist ? fmt.n(lastWaist.waist, 1) : '–'}<small>cm</small></div>
        <div class="tiny muted">${lastWaist && firstWaist && firstWaist !== lastWaist ? `${lastWaist.waist - firstWaist.waist > 0 ? '+' : ''}${fmt.n(lastWaist.waist - firstWaist.waist, 1)} cm seit Start` : 'wöchentlich messen'}</div></div>
    </div>

    <div class="card" style="margin-top:14px">
      <div class="card-title"><h3>${ic('chart')} Körperwerte</h3></div>
      <div class="seg" style="margin-bottom:10px">${Object.entries(METRICS).map(([k, m]) => html`<button data-metric="${k}" class="${k === metric ? 'on' : ''}">${m.label}</button>`)}</div>
      <div id="mchart"></div>
      <p class="tiny muted" id="mnote" style="margin:6px 0 0"></p>
    </div>

    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));margin-top:14px">
      <div class="card"><div class="card-title"><h3>${ic('fire')} Kalorien pro Tag</h3><span class="small muted num">Ø ${fmt.n(avg(nut, 'kcal'))} kcal</span></div><div id="kcal"></div></div>
      <div class="card"><div class="card-title"><h3>🥩 Eiweiss pro Tag</h3><span class="small muted num">Ø ${fmt.n(avg(nut, 'protein'))} g</span></div><div id="protein"></div></div>
    </div>

    <div class="card" style="margin-top:14px">
      <div class="card-title"><h3>${ic('dumbbell')} Training</h3></div>
      <div class="grid-4" style="margin-bottom:12px">
        <div><div class="kpi-label">Einheiten gesamt</div><b class="num" style="font-size:1.3rem">${d.totals.n}</b></div>
        <div><div class="kpi-label">Trainingszeit</div><b class="num" style="font-size:1.3rem">${fmt.n(d.totals.minutes / 60, 1)} h</b></div>
        <div><div class="kpi-label">Bewegtes Gewicht</div><b class="num" style="font-size:1.3rem">${d.totals.volume >= 1000 ? `${fmt.n(d.totals.volume / 1000, 1)} t` : `${fmt.n(d.totals.volume)} kg`}</b></div>
        <div><div class="kpi-label">Wochen-Serie</div><b class="num" style="font-size:1.3rem">${d.totals.streak} 🔥</b></div>
      </div>
      <div class="kpi-label">Einheiten pro Woche</div><div id="weekly"></div>
    </div>

    ${d.strength.length ? html`<h2 style="margin-top:22px">Kraftentwicklung</h2><p class="small muted">Geschätztes Maximalgewicht (1RM) pro Training.</p>
      <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))">${d.strength.map((s, i) => {
        const p = s.points; const gain = p.length >= 2 ? p.at(-1).e1rm - p[0].e1rm : 0;
        return html`<div class="card"><div class="card-title"><h3>${s.name}</h3>${p.length >= 2 ? html`<span class="small ${gain >= 0 ? 'delta-down' : 'delta-up'} num">${gain >= 0 ? '+' : ''}${fmt.n(gain, 1)} kg</span>` : ''}</div><div id="str${i}"></div></div>`;
      })}</div>` : ''}

    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));margin-top:14px">
      <div class="card"><div class="card-title"><h3>${ic('trophy')} Erreichte Ziele</h3></div>
        ${d.goals.length ? html`<div class="list">${d.goals.map((g) => html`<div class="list-item"><span style="font-size:1.3rem">🏆</span><div class="grow"><b>${g.title}</b><div class="tiny muted">${fmt.date(g.achieved_at.slice(0, 10))}</div></div></div>`)}</div>`
          : html`<p class="small muted">Deine ersten Meilensteine erscheinen hier – z. B. erstes Training, 5 Trainings, erste Kilos geschafft.</p>`}</div>
      <div class="card"><div class="card-title"><h3>${ic('calendar')} Check-ins</h3><span class="tiny muted">${cks.length} Einträge</span></div>
        ${cks.length ? html`<div class="list" style="max-height:340px;overflow:auto">${[...cks].reverse().map((c) => html`<div class="list-item"><div class="grow"><b>${fmt.date(c.date)}</b>
          <div class="tiny muted">${[c.weight && `${fmt.n(c.weight, 1)} kg`, c.body_fat && `${fmt.n(c.body_fat, 1)} % KFA`, c.waist && `Taille ${fmt.n(c.waist, 1)} cm`, c.sleep != null && `Schlaf ${fmt.n(c.sleep, 1)} h`, c.energy && `Energie ${c.energy}/5`, c.source !== 'manual' && c.source].filter(Boolean).join(' · ')}</div>
          ${c.notes ? html`<div class="tiny muted">📝 ${c.notes}</div>` : ''}</div><button class="btn sm ghost" data-del="${c.id}" aria-label="Check-in löschen">${ic('trash')}</button></div>`)}</div>`
          : html`<p class="small muted">Noch keine Check-ins.</p>`}</div>
    </div>`);

  // Körperwerte-Chart
  const drawMetric = () => {
    const m = METRICS[metric];
    const data = metric === 'lean' ? d.lean.map((x) => ({ x: x.date, y: x.lean })) : cks.filter((c) => c[metric] != null).map((c) => ({ x: c.date, y: c[metric] }));
    const el = main.querySelector('#mchart');
    el.innerHTML = '';
    lineChart(el, data, { unit: m.unit, height: 200, target: metric === 'weight' ? d.profile.target_weight || null : null, targetLabel: 'Wunschgewicht' });
    const note = main.querySelector('#mnote');
    if (metric === 'lean') note.textContent = 'Magermasse = Gewicht × (1 − Körperfett). Steigt sie, baust du Muskeln auf.';
    else if (data.length >= 2) {
      const diff = data.at(-1).y - data[0].y;
      note.textContent = `${diff > 0 ? '+' : ''}${fmt.n(diff, 1)} ${m.unit} seit ${fmt.date(data[0].x)}`;
    } else note.textContent = 'Erfasse diesen Wert bei deinem wöchentlichen Check-in.';
  };
  drawMetric();
  on(main, 'click', '[data-metric]', (e, b) => {
    metric = b.dataset.metric;
    main.querySelectorAll('[data-metric]').forEach((x) => x.classList.toggle('on', x === b));
    drawMetric();
  });

  // Ernährung: letzte 14 Tage inkl. Tage ohne Eintrag (0)
  const days = Array.from({ length: 14 }, (_, i) => addDays(today(), i - 13));
  const byDate = Object.fromEntries(d.nutrition.map((n) => [n.date, n]));
  barChart(main.querySelector('#kcal'), days.map((x) => ({ x, y: byDate[x]?.kcal || 0 })), { unit: 'kcal', target: t.kcal });
  barChart(main.querySelector('#protein'), days.map((x) => ({ x, y: byDate[x]?.protein || 0 })), { unit: 'g', target: t.protein, overIsBad: false });

  // Training pro Woche (letzte 8 Wochen inkl. leerer Wochen)
  const monday = (() => { const x = new Date(today() + 'T12:00:00'); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x.toISOString().slice(0, 10); })();
  const weeks = Array.from({ length: 8 }, (_, i) => addDays(monday, (i - 7) * 7));
  const wk = Object.fromEntries(weekly.map((w) => [w.week, w]));
  barChart(main.querySelector('#weekly'), weeks.map((w) => ({ x: w, y: wk[w]?.count || 0, label: `Woche ab ${fmt.date(w)} · ${fmt.n(wk[w]?.minutes || 0)} Min.` })),
    { unit: 'Einheiten', target: d.profile.training_days?.length || null, overIsBad: false, height: 150 });

  d.strength.forEach((s, i) => lineChart(main.querySelector(`#str${i}`), s.points.map((p) => ({ x: p.date, y: p.e1rm })), { unit: 'kg', height: 140 }));

  on(main, 'click', '[data-checkin]', () => checkinSheet(() => render(main, params)));
  on(main, 'click', '[data-del]', async (e, b) => {
    if (!(await confirmDialog('Check-in löschen?', 'Dieser Eintrag wird dauerhaft entfernt.', 'Löschen', true))) return;
    await api.del(`/checkins/${b.dataset.del}`);
    toast('Gelöscht'); render(main, params);
  });
}

/** Wöchentlicher Check-in (Gewicht, Körperfett, Umfänge, Schlaf, Energie) */
export function checkinSheet(after) {
  const s = sheet('Check-in', html`<form id="ck">
    <p class="small muted">Am besten morgens nach dem Aufstehen, vor dem Frühstück – einmal pro Woche reicht für einen verlässlichen Trend.</p>
    <label class="field"><span>Datum</span><input type="date" name="date" value="${today()}" max="${today()}"></label>
    <div class="grid-2">
      <label class="field"><span>Gewicht</span><div class="input-unit"><input name="weight" type="number" inputmode="decimal" step="0.1" min="30" max="300" autofocus><em>kg</em></div></label>
      <label class="field"><span>Körperfett (optional)</span><div class="input-unit"><input name="body_fat" type="number" inputmode="decimal" step="0.1" min="3" max="60"><em>%</em></div></label>
      <label class="field"><span>Taille</span><div class="input-unit"><input name="waist" type="number" inputmode="decimal" step="0.5" min="40" max="200"><em>cm</em></div></label>
      <label class="field"><span>Hüfte</span><div class="input-unit"><input name="hip" type="number" inputmode="decimal" step="0.5" min="50" max="200"><em>cm</em></div></label>
    </div>
    <details style="margin-bottom:12px"><summary class="small" style="cursor:pointer;margin-bottom:10px">Weitere Umfänge</summary>
      <div class="grid-2">
        <label class="field"><span>Brust</span><div class="input-unit"><input name="chest" type="number" inputmode="decimal" step="0.5"><em>cm</em></div></label>
        <label class="field"><span>Oberarm</span><div class="input-unit"><input name="arm" type="number" inputmode="decimal" step="0.5"><em>cm</em></div></label>
        <label class="field"><span>Oberschenkel</span><div class="input-unit"><input name="thigh" type="number" inputmode="decimal" step="0.5"><em>cm</em></div></label>
      </div></details>
    <div class="grid-2">
      <label class="field"><span>Schlaf (Ø pro Nacht)</span><div class="input-unit"><input name="sleep" type="number" inputmode="decimal" step="0.5" min="0" max="14"><em>h</em></div></label>
      <div class="field"><span>Energie</span><div class="chips" id="energy">${[1, 2, 3, 4, 5].map((n) => html`<button type="button" class="chip" data-e="${n}">${['😫', '😕', '😐', '🙂', '💪'][n - 1]}</button>`)}</div></div>
    </div>
    <label class="field"><span>Notizen</span><textarea name="notes" rows="2" maxlength="500" placeholder="z. B. viel Stress, neue Schuhe, krank …"></textarea></label>
    <button class="btn primary block lg" type="submit">Speichern</button></form>`);
  let energy = null;
  on(s.el, 'click', '[data-e]', (e, b) => {
    energy = Number(b.dataset.e);
    s.el.querySelectorAll('[data-e]').forEach((x) => x.classList.toggle('on', x === b));
  });
  s.el.querySelector('#ck').onsubmit = async (e) => {
    e.preventDefault();
    const fd = Object.fromEntries([...new FormData(e.target)].filter(([, v]) => v !== ''));
    if (energy) fd.energy = energy;
    try {
      const r = await api.post('/checkins', fd);
      s.close();
      toast(r.queued ? '📡 Check-in offline gespeichert – wird synchronisiert' : 'Check-in gespeichert ✓');
      if (r.insights?.length) setTimeout(() => toast(`🤖 ${r.insights[0].title}`, 'ok', 4500), 600);
      after?.();
    } catch (err) { toast(err.message, 'err'); }
  };
}
