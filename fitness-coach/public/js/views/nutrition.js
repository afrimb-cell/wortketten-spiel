// Ernährung: Ernährungsplan, Rezepte, Lebensmitteltausch, Tagebuch/Tracker, Barcode, Einkaufsliste
import { api, offline } from '../api.js';
import { html, mount, raw, fmt, ic, toast, loading, errorBox, on, sheet, MEALS, MEAL_COLORS, today, addDays, confirmDialog, esc } from '../ui.js';
import { ring, macroBlock } from '../charts.js';
import { scanBarcode } from './scanner.js';

const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];
const todayIdx = () => (new Date().getDay() + 6) % 7;
const state = { day: todayIdx(), date: today() };

export async function render(main, params) {
  const tab = params[0] || 'plan';
  mount(main, html`
    <div class="page-head"><div><div class="eyebrow">Ernährung</div><h1>${tab === 'diary' ? 'Tagebuch' : tab === 'shopping' ? 'Einkaufsliste' : 'Ernährungsplan'}</h1></div></div>
    <div class="seg" style="margin-bottom:16px">
      <button data-tab="plan" class="${tab === 'plan' ? 'on' : ''}">Plan & Rezepte</button>
      <button data-tab="diary" class="${tab === 'diary' ? 'on' : ''}">Tagebuch</button>
      <button data-tab="shopping" class="${tab === 'shopping' ? 'on' : ''}">Einkaufsliste</button>
    </div><div id="tab"></div>`);
  on(main, 'click', '[data-tab]', (e, b) => { location.hash = `#/nutrition${b.dataset.tab === 'plan' ? '' : '/' + b.dataset.tab}`; });
  const el = main.querySelector('#tab');
  if (tab === 'diary') return diary(el);
  if (tab === 'shopping') return shopping(el);
  return plan(el);
}

/* ======================= Ernährungsplan ======================= */
async function plan(el) {
  loading(el, 3);
  let data;
  try { data = await api.get('/mealplan'); } catch (e) { return errorBox(el, e, () => plan(el)); }
  const { plan: mp, targets: t } = data;
  const draw = () => {
    const d = mp.days[state.day];
    mount(el, html`
      <div class="card accent">
        <div class="row between wrap"><div><div class="kpi-label">Dein Tagesziel</div><div class="kpi">${fmt.n(t.kcal)}<small>kcal</small></div></div>
          <div class="small muted" style="text-align:right">Grundumsatz ${fmt.n(t.bmr)} kcal<br>Gesamtumsatz ${fmt.n(t.tdee)} kcal<br>${t.deficit < 0 ? `Defizit ${fmt.n(-t.deficit)} kcal` : t.deficit > 0 ? `Überschuss ${fmt.n(t.deficit)} kcal` : 'Erhaltung'}</div></div>
        <div style="margin-top:12px">${raw(macroBlock({ protein: t.protein, carbs: t.carbs, fat: t.fat }, t))}</div>
        <p class="tiny muted" style="margin:10px 0 0">Wird automatisch neu berechnet, sobald sich dein Gewicht verändert.</p>
      </div>
      <div class="row" style="margin:16px 0 12px"><div class="seg" style="flex:1">${DAYS.map((n, i) => html`<button data-day="${i}" class="${i === state.day ? 'on' : ''}">${n}${i === todayIdx() ? '•' : ''}</button>`)}</div>
        <button class="icon-btn" data-regen title="Neuen Plan erstellen" aria-label="Neuen Ernährungsplan erstellen">${ic('refresh')}</button></div>
      <div class="row between small muted" style="margin-bottom:10px"><span>${d.dayName}</span><span class="num">${fmt.n(d.totals.kcal)} kcal · E ${d.totals.protein} g · KH ${d.totals.carbs} g · F ${d.totals.fat} g</span></div>
      <div class="stack">${Object.entries(d.meals).map(([k, m]) => html`<div class="card click meal-card" data-meal="${k}">
        <div class="meal-img" style="background:${MEAL_COLORS[k]}">${m.emoji}</div>
        <div style="flex:1;min-width:0"><div class="eyebrow" style="color:var(--text-2)">${MEALS[k]}</div><b>${m.name}</b>
          <div class="tiny muted" style="margin-top:4px">${fmt.n(m.nutrients.kcal)} kcal · E ${fmt.n(m.nutrients.protein)} g · KH ${fmt.n(m.nutrients.carbs)} g · F ${fmt.n(m.nutrients.fat)} g · ${m.minutes} Min.</div>
          ${m.adapted ? html`<span class="badge info" style="margin-top:6px">an dich angepasst</span>` : ''}</div>${ic('chevron')}</div>`)}</div>
      <p class="tiny muted" style="margin-top:14px">Ernährungsform: ${mp.diet}. Allergien und Abneigungen aus deinem Profil sind berücksichtigt. Mengen sind auf dein Ziel skaliert.</p>`);
  };
  draw();
  on(el, 'click', '[data-day]', (e, b) => { state.day = Number(b.dataset.day); draw(); });
  on(el, 'click', '[data-regen]', async () => {
    if (!(await confirmDialog('Neuen Ernährungsplan erstellen?', 'Die KI stellt neue Rezepte für die ganze Woche zusammen.', 'Neu erstellen'))) return;
    const r = await api.post('/mealplan/regenerate');
    Object.assign(mp, r.plan); toast('Neuer Ernährungsplan erstellt'); draw();
  });
  on(el, 'click', '[data-meal]', (e, c) => mealSheet(mp, state.day, c.dataset.meal, (np) => { Object.assign(mp, np); draw(); }));
}

function mealSheet(mp, day, meal, onChange) {
  const m = mp.days[day].meals[meal];
  const s = sheet(`${MEALS[meal]} · ${mp.days[day].dayName}`, html`
    <div class="recipe-hero" style="background:${MEAL_COLORS[meal]}">${m.emoji}</div>
    <h2>${m.name}</h2>
    <div class="row wrap small muted" style="margin-bottom:12px"><span>⏱ ${m.minutes} Min.</span><span>🔥 ${fmt.n(m.nutrients.kcal)} kcal</span></div>
    <div class="grid-3" style="gap:8px">${[['Eiweiss', 'protein', '--c-protein'], ['Kohlenhydrate', 'carbs', '--c-carbs'], ['Fett', 'fat', '--c-fat']].map(([n, k, c]) => html`<div class="card flat" style="padding:10px 12px"><div class="tiny muted"><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:var(${c});margin-right:6px"></span>${n}</div><b class="num">${fmt.n(m.nutrients[k])} g</b></div>`)}</div>
    ${m.note ? html`<p class="tiny" style="color:var(--accent);margin-top:10px">${m.note}</p>` : ''}
    <h3 style="margin-top:18px">Zutaten (1 Portion)</h3>
    <div>${m.ingredients.map((i) => html`<div class="ing"><b class="num" style="width:64px">${fmt.n(i.g)} g</b><span style="flex:1">${i.name}</span><button class="btn sm ghost" data-swap="${i.food}" title="Lebensmittel austauschen">${ic('swap')}</button></div>`)}</div>
    <h3 style="margin-top:18px">Zubereitung</h3>
    <ol class="steps small">${m.steps.map((x) => html`<li>${x}</li>`)}</ol>
    <div class="row" style="margin-top:16px"><button class="btn block" data-recipe-swap>${ic('refresh')} Anderes Rezept</button><button class="btn primary block" data-log>${ic('plus')} Gegessen</button></div>`);
  on(s.el, 'click', '[data-swap]', async (e, b) => {
    const subs = await api.get(`/mealplan/substitutes?food=${encodeURIComponent(b.dataset.swap)}`);
    if (!subs.length) return toast('Keine passende Alternative gefunden.');
    const s2 = sheet('Lebensmittel austauschen', html`<p class="small muted">Menge wird automatisch auf gleiche Kalorien umgerechnet.</p>
      <div class="list">${subs.map((f) => html`<div class="food-result" data-to="${f.id}"><div style="flex:1"><b>${f.name}</b><div class="tiny muted">pro 100 g: ${f.kcal} kcal · E ${f.protein} g · KH ${f.carbs} g · F ${f.fat} g</div></div>${ic('chevron')}</div>`)}</div>`);
    on(s2.el, 'click', '[data-to]', async (ev, c) => {
      try {
        const r = await api.post('/mealplan/swap-ingredient', { day, meal, food: b.dataset.swap, to: c.dataset.to });
        s2.close(); s.close(); onChange(r.plan); toast('Lebensmittel getauscht');
        mealSheet(r.plan, day, meal, onChange);
      } catch (err) { toast(err.message, 'err'); }
    });
  });
  s.el.querySelector('[data-recipe-swap]').onclick = async () => {
    const list = await api.get(`/mealplan/recipes?meal=${meal}`);
    const s2 = sheet('Rezept wählen', html`<div class="list">${list.map((r) => html`<div class="food-result" data-rid="${r.id}"><div class="meal-img" style="width:48px;height:48px;font-size:1.5rem;border-radius:12px;background:${MEAL_COLORS[meal]}">${r.emoji}</div><div style="flex:1"><b>${r.name}</b><div class="tiny muted">${r.minutes} Min. · E ${fmt.n(r.nutrients.protein)} g (Grundrezept)</div></div>${ic('chevron')}</div>`)}</div>`);
    on(s2.el, 'click', '[data-rid]', async (ev, c) => {
      try {
        const r = await api.post('/mealplan/swap-recipe', { day, meal, recipeId: c.dataset.rid });
        s2.close(); s.close(); onChange(r.plan); toast('Rezept getauscht');
      } catch (err) { toast(err.message, 'err'); }
    });
  };
  s.el.querySelector('[data-log]').onclick = async () => {
    const nu = m.nutrients;
    const r = await api.post('/mealplan/log', { day, meal, date: today(), _display: { name: m.name, grams: m.ingredients.reduce((a, i) => a + i.g, 0), kcal: nu.kcal, protein: nu.protein, carbs: nu.carbs, fat: nu.fat } });
    s.close(); savedToast(r, `${MEALS[meal]} im Tagebuch eingetragen ✓`);
  };
}

/* ======================= Tagebuch / Tracker ======================= */
// Anzeige-Daten für Einträge, die offline in der Warteschlange landen
const display = (name, per100, grams) => {
  const k = grams / 100;
  return { name, grams, kcal: per100.kcal * k, protein: per100.protein * k, carbs: per100.carbs * k, fat: per100.fat * k };
};
const savedToast = (r, msg) => toast(r?.queued ? '📡 Offline gespeichert – wird synchronisiert' : msg);

// Frisches Element pro Aufbau, damit sich delegierte Listener nicht stapeln
function fresh(el) { const n = el.cloneNode(false); el.replaceWith(n); return n; }

async function diary(el) {
  el = fresh(el);
  loading(el, 3);
  let d;
  try { d = await api.get(`/diary?date=${state.date}`); } catch (e) { return errorBox(el, e, () => diary(el)); }
  const t = d.targets;
  const left = Math.round(t.kcal - d.totals.kcal);
  const byMeal = Object.fromEntries(Object.keys(MEALS).map((k) => [k, d.entries.filter((x) => x.meal === k)]));
  mount(el, html`
    <div class="row" style="margin-bottom:12px"><button class="icon-btn" data-date="-1" aria-label="Vorheriger Tag">${ic('back')}</button>
      <div style="flex:1;text-align:center"><b>${d.date === today() ? 'Heute' : fmt.weekday(d.date)}</b><div class="tiny muted">${fmt.date(d.date)}</div></div>
      <button class="icon-btn" data-date="1" ${d.date >= today() ? 'disabled' : ''} aria-label="Nächster Tag">${ic('chevron')}</button></div>
    <div class="card">
      <div class="row" style="gap:18px">
        ${raw(ring(d.totals.kcal, t.kcal, { size: 126, label: `<div class="num" style="font-size:1.45rem;font-weight:800">${fmt.n(Math.abs(left))}</div>`, sub: left >= 0 ? 'kcal übrig' : 'kcal zu viel' }))}
        <div style="flex:1" class="small">
          <div class="row between"><span class="muted">Tagesziel</span><b class="num">${fmt.n(t.kcal)} kcal</b></div>
          <div class="row between"><span class="muted">Gegessen</span><b class="num">${fmt.n(d.totals.kcal)} kcal</b></div>
          <div class="row between"><span class="muted">Wasser</span><b class="num">${fmt.n(d.water / 1000, 1)} / ${fmt.n(t.water / 1000, 1)} l</b></div>
          <div class="row" style="gap:6px;margin-top:8px"><button class="btn sm" data-water="250">${ic('drop')} +250 ml</button><button class="btn sm" data-water="-250">−</button></div>
        </div>
      </div>
      <div style="margin-top:14px">${raw(macroBlock(d.totals, t))}</div>
    </div>
    ${d.tips.map((tp) => html`<div class="suggestion" style="margin-top:12px"><span>🤖</span><div>${tp.text}</div></div>`)}
    <div class="stack" style="margin-top:14px">${Object.entries(MEALS).map(([k, name]) => html`<div class="card">
      <div class="card-title"><h3>${name}</h3><span class="small muted num">${fmt.n(byMeal[k].reduce((a, x) => a + x.kcal, 0))} kcal</span></div>
      ${byMeal[k].length ? html`<div class="list">${byMeal[k].map((x) => html`<div class="list-item"><div class="grow"><div class="ellipsis"><b>${x.name}</b></div><div class="tiny muted">${x.pending ? html`<span class="badge warn" style="margin-right:6px" title="Wird synchronisiert, sobald du online bist">offline</span>` : ''}${fmt.n(x.grams)} g · E ${fmt.n(x.protein, 1)} g · KH ${fmt.n(x.carbs, 1)} g · F ${fmt.n(x.fat, 1)} g</div></div><b class="num small">${fmt.n(x.kcal)}</b><button class="btn sm ghost" data-del="${x.id}" aria-label="Eintrag löschen">${ic('trash')}</button></div>`)}</div>` : ''}
      <button class="btn sm block" data-add="${k}" style="margin-top:8px">${ic('plus')} Hinzufügen</button></div>`)}</div>`);

  on(el, 'click', '[data-date]', (e, b) => { state.date = addDays(state.date, Number(b.dataset.date)); diary(el); });
  on(el, 'click', '[data-water]', async (e, b) => {
    try { await api.post('/water', { ml: Number(b.dataset.water), date: state.date }); diary(el); } catch (err) { toast(err.message, 'err'); }
  });
  on(el, 'click', '[data-del]', async (e, b) => {
    const id = b.dataset.del;
    try {
      if (id.startsWith('q-')) offline.dequeue(id.slice(2)); // noch nicht synchronisiert → nur lokal entfernen
      else await api.del(`/diary/${id}`);
      diary(el);
    } catch (err) { toast(err.message, 'err'); }
  });
  on(el, 'click', '[data-add]', (e, b) => addFoodSheet(b.dataset.add, () => diary(el)));
}

function addFoodSheet(meal, after) {
  const s = sheet(`${MEALS[meal]} hinzufügen`, html`
    <div class="row"><div class="input-unit" style="flex:1"><input type="search" id="fq" placeholder="Lebensmittel suchen …" autocomplete="off" aria-label="Lebensmittel suchen"><em>${ic('search')}</em></div>
      <button class="icon-btn" data-scan title="Barcode scannen" aria-label="Barcode scannen" style="width:46px;height:46px">${ic('barcode')}</button></div>
    <div class="row small" style="margin:8px 0;gap:8px"><button class="btn sm" data-online>Online-Suche (Open Food Facts)</button><button class="btn sm ghost" data-custom>Eigenes Lebensmittel</button></div>
    <div id="results"><p class="tiny muted">Tipp: Suche z. B. „Magerquark“, „Pouletbrust“ oder scanne den Barcode einer Verpackung.</p></div>`);
  const input = s.el.querySelector('#fq');
  const results = s.el.querySelector('#results');
  let timer, items = [];
  const search = async (online = false) => {
    const q = input.value.trim();
    if (q.length < 2) return;
    results.innerHTML = '<p class="tiny muted">Suche …</p>';
    try {
      items = await api.get(`/foods/search?q=${encodeURIComponent(q)}${online ? '&online=1' : ''}`);
      results.innerHTML = items.length ? String(html`<div class="list">${items.map((f, i) => html`<div class="food-result" data-pick="${i}"><div style="flex:1;min-width:0"><b class="ellipsis" style="display:block">${f.name}</b><div class="tiny muted">${f.kcal} kcal · E ${fmt.n(f.protein, 1)} g · KH ${fmt.n(f.carbs, 1)} g · F ${fmt.n(f.fat, 1)} g / 100 g${f.online ? ' · online' : ''}</div>${f.warning ? html`<div class="tiny" style="color:var(--warn)">${f.warning}</div>` : ''}</div>${ic('plus')}</div>`)}</div>`)
        : String(html`<p class="small muted">Nichts gefunden. ${online ? '' : raw('Versuche die Online-Suche oder erfasse das Lebensmittel selbst.')}</p>`);
    } catch (e) {
      results.innerHTML = e.status === 0
        ? '<p class="small muted">📡 Offline: Die Suche braucht eine Verbindung. Nutze „Zuletzt gegessen“ (Feld leeren) oder trage Mahlzeiten aus deinem Ernährungsplan mit „Gegessen“ ein.</p>'
        : `<p class="error-msg">${esc(e.message)}</p>`;
    }
  };
  // Zuletzt gegessen: Antippen öffnet die Menge, „+“ trägt die zuletzt verwendete Menge direkt ein
  let recent = [];
  const showRecent = async () => {
    recent = await api.get('/foods/recent').catch(() => []);
    if (!recent.length || input.value.trim().length >= 2) return;
    results.innerHTML = String(html`<div class="kpi-label" style="margin:4px 0 6px">Zuletzt gegessen</div><div class="list">${recent.map((f, i) => html`<div class="food-result" data-recent="${i}"><div style="flex:1;min-width:0"><b class="ellipsis" style="display:block">${f.name}</b><div class="tiny muted">${fmt.n(f.lastGrams)} g · ${fmt.n((f.kcal * f.lastGrams) / 100)} kcal</div></div><button class="btn sm" data-quick="${i}" aria-label="${f.name} mit ${f.lastGrams} g eintragen">${ic('plus')} ${fmt.n(f.lastGrams)} g</button></div>`)}</div>`);
  };
  showRecent();
  on(s.el, 'click', '[data-quick]', async (e, b) => {
    e.stopPropagation();
    const f = recent[Number(b.dataset.quick)];
    try {
      const r = await api.post('/diary', { ref: f.ref, grams: f.lastGrams, meal, date: state.date, _display: display(f.name, f, f.lastGrams) });
      s.close(); savedToast(r, `${f.name} eingetragen ✓`); after();
    } catch (err) { toast(err.message, 'err'); }
  });
  on(s.el, 'click', '[data-recent]', (e, b) => {
    if (e.target.closest('[data-quick]')) return;
    const f = recent[Number(b.dataset.recent)];
    amountSheet({ ...f, defaultGrams: f.lastGrams }, meal, () => { s.close(); after(); });
  });
  input.addEventListener('input', () => { clearTimeout(timer); if (input.value.trim().length < 2) { showRecent(); return; } timer = setTimeout(() => search(false), 250); });
  setTimeout(() => input.focus(), 100);
  s.el.querySelector('[data-online]').onclick = () => search(true);
  s.el.querySelector('[data-custom]').onclick = () => customFoodSheet(null, (f) => amountSheet(f, meal, () => { s.close(); after(); }));
  s.el.querySelector('[data-scan]').onclick = async () => {
    const code = await scanBarcode();
    if (!code) return;
    try {
      const f = await api.get(`/foods/barcode/${code}`);
      amountSheet(f, meal, () => { s.close(); after(); });
    } catch (e) {
      toast(e.message, 'err', 4000);
      if (e.status === 404) customFoodSheet(code, (f) => amountSheet(f, meal, () => { s.close(); after(); }));
    }
  };
  on(s.el, 'click', '[data-pick]', (e, b) => amountSheet(items[Number(b.dataset.pick)], meal, () => { s.close(); after(); }));
}

function amountSheet(f, meal, after) {
  const s = sheet(f.name, html`
    <p class="small muted">pro 100 g: ${f.kcal} kcal · E ${fmt.n(f.protein, 1)} g · KH ${fmt.n(f.carbs, 1)} g · F ${fmt.n(f.fat, 1)} g</p>
    <label class="field"><span>Menge</span><div class="input-unit"><input type="number" id="grams" inputmode="decimal" min="1" value="${f.defaultGrams || f.unit || 100}"><em>g</em></div></label>
    <div class="chips" style="margin-bottom:12px">${[50, 100, 150, 200, 250].map((g) => html`<button class="chip" data-g="${g}">${g} g</button>`)}${f.unit ? html`<button class="chip" data-g="${f.unit}">1 Stück (${f.unit} g)</button>` : ''}</div>
    <div class="card flat" id="prev"></div>
    <button class="btn primary block lg" data-ok style="margin-top:14px">Eintragen</button>`);
  const g = s.el.querySelector('#grams');
  const prev = () => {
    const k = (Number(g.value) || 0) / 100;
    s.el.querySelector('#prev').innerHTML = `<div class="row between"><b>${fmt.n(f.kcal * k)} kcal</b><span class="small muted">E ${fmt.n(f.protein * k, 1)} g · KH ${fmt.n(f.carbs * k, 1)} g · F ${fmt.n(f.fat * k, 1)} g</span></div>`;
  };
  prev();
  g.addEventListener('input', prev);
  on(s.el, 'click', '[data-g]', (e, b) => { g.value = b.dataset.g; prev(); });
  s.el.querySelector('[data-ok]').onclick = async () => {
    try {
      const r = await api.post('/diary', { ref: f.ref, grams: Number(g.value), meal, date: state.date, _display: display(f.name, f, Number(g.value)) });
      s.close(); savedToast(r, 'Eingetragen ✓'); after();
    } catch (err) { toast(err.message, 'err'); }
  };
}

function customFoodSheet(barcode, after) {
  const s = sheet('Eigenes Lebensmittel', html`<form id="cf">
    ${barcode ? html`<p class="small muted">Barcode: ${barcode}</p>` : ''}
    <label class="field"><span>Name</span><input name="name" required maxlength="120"></label>
    <label class="field"><span>Marke (optional)</span><input name="brand" maxlength="80"></label>
    <p class="small muted">Nährwerte pro 100 g (siehe Verpackung):</p>
    <div class="grid-2"><label class="field"><span>Kalorien</span><input name="kcal" type="number" inputmode="decimal" step="any" required></label>
      <label class="field"><span>Eiweiss g</span><input name="protein" type="number" inputmode="decimal" step="any"></label>
      <label class="field"><span>Kohlenhydrate g</span><input name="carbs" type="number" inputmode="decimal" step="any"></label>
      <label class="field"><span>Fett g</span><input name="fat" type="number" inputmode="decimal" step="any"></label></div>
    <button class="btn primary block" type="submit">Speichern</button></form>`);
  s.el.querySelector('#cf').onsubmit = async (e) => {
    e.preventDefault();
    const fd = Object.fromEntries(new FormData(e.target));
    try {
      const f = await api.post('/foods/custom', { ...fd, barcode });
      s.close(); after(f);
    } catch (err) { toast(err.message, 'err'); }
  };
}

/* ======================= Einkaufsliste ======================= */
async function shopping(el) {
  const CK = 'fc_shop_checked';
  let range = 'week', list = [];
  const getChecked = () => new Set(JSON.parse(localStorage.getItem(CK) || '[]'));
  const draw = async () => {
    loading(el, 2);
    const days = range === 'rest' ? Array.from({ length: 7 - todayIdx() }, (_, i) => todayIdx() + i).join(',') : '';
    try { list = await api.get(`/shopping-list${days ? `?days=${days}` : ''}`); } catch (e) { return errorBox(el, e, draw); }
    const checked = getChecked();
    mount(el, html`
      <div class="row" style="margin-bottom:12px"><div class="seg" style="flex:1"><button data-range="week" class="${range === 'week' ? 'on' : ''}">Ganze Woche</button><button data-range="rest" class="${range === 'rest' ? 'on' : ''}">Ab heute</button></div>
        <button class="icon-btn" data-share title="Teilen" aria-label="Einkaufsliste teilen">${ic('send')}</button></div>
      <p class="tiny muted">Automatisch aus deinem Ernährungsplan erstellt. Mengen sind gerundet.</p>
      ${list.length ? html`<div class="stack">${list.map((g) => html`<div class="card"><h3>${g.name}</h3><div class="list">${g.items.map((i) => html`
        <label class="list-item" style="cursor:pointer"><input type="checkbox" data-item="${i.food}" ${checked.has(i.food) ? 'checked' : ''} style="width:22px;height:22px;min-height:22px;flex:none">
          <span class="grow" style="${checked.has(i.food) ? 'text-decoration:line-through;opacity:.5' : ''}">${i.name}</span>
          <b class="num small">${i.pieces ? `${i.pieces} Stk. (${fmt.n(i.grams)} g)` : i.grams >= 1000 ? `${fmt.n(i.grams / 1000, 1)} kg` : `${fmt.n(i.grams)} g`}</b></label>`)}</div></div>`)}</div>
      <button class="btn ghost block" data-reset style="margin-top:12px">Häkchen zurücksetzen</button>` : html`<div class="card empty">Noch kein Ernährungsplan vorhanden.</div>`}`);
  };
  on(el, 'change', '[data-item]', (e, c) => {
    const set = getChecked();
    if (c.checked) set.add(c.dataset.item); else set.delete(c.dataset.item);
    localStorage.setItem(CK, JSON.stringify([...set]));
    const span = c.parentElement.querySelector('.grow');
    span.style.textDecoration = c.checked ? 'line-through' : ''; span.style.opacity = c.checked ? '.5' : '';
  });
  on(el, 'click', '[data-reset]', () => { localStorage.removeItem(CK); draw(); });
  on(el, 'click', '[data-range]', (e, b) => { range = b.dataset.range; draw(); });
  on(el, 'click', '[data-share]', async () => {
    const text = list.map((g) => `${g.name}:\n${g.items.map((i) => `• ${i.name} – ${i.pieces ? i.pieces + ' Stk.' : fmt.n(i.grams) + ' g'}`).join('\n')}`).join('\n\n');
    try {
      if (navigator.share) await navigator.share({ title: 'Einkaufsliste', text });
      else { await navigator.clipboard.writeText(text); toast('In die Zwischenablage kopiert'); }
    } catch { /* abgebrochen */ }
  });
  draw();
}
