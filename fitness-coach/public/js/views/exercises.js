// Übungsbibliothek & Übungsdetails
import { api } from '../api.js';
import { html, mount, raw, fmt, ic, toast, loading, errorBox, on, sheet, LEVELS, CAT_NAMES, repsLabel, esc, confirmDialog } from '../ui.js';
import { figureThumb, exerciseFigure, videoEmbed } from '../figure.js';
import { lineChart } from '../charts.js';

let cache = null;
const state = { cat: '', q: '', mine: true };

export async function render(main, params) {
  if (params[0]) {
    mount(main, html`<a class="btn ghost" href="#/exercises" style="padding-left:0">${ic('back')} Übungen</a><div id="detail"></div>`);
    return detail(main.querySelector('#detail'), params[0]);
  }
  loading(main, 3);
  try { cache = await api.get('/exercises'); } catch (e) { return errorBox(main, e, () => render(main, params)); }
  mount(main, html`
    <div class="page-head"><div><div class="eyebrow">Bibliothek</div><h1>Übungen</h1></div><span class="badge">${cache.length} Übungen</span></div>
    <div class="row" style="margin-bottom:12px"><div class="input-unit" style="flex:1"><input type="search" id="q" placeholder="Übung oder Muskel suchen …" value="${state.q}" aria-label="Suchen"><em>${ic('search')}</em></div></div>
    <div class="seg" id="cats" style="margin-bottom:10px">
      <button data-cat="" class="${state.cat === '' ? 'on' : ''}">Alle</button>
      ${Object.entries(CAT_NAMES).map(([k, v]) => html`<button data-cat="${k}" class="${state.cat === k ? 'on' : ''}">${v}</button>`)}
    </div>
    <label class="row small muted" style="margin-bottom:14px;gap:8px;cursor:pointer"><input type="checkbox" id="mine" ${state.mine ? 'checked' : ''} style="width:20px;min-height:20px;height:20px"> Nur Übungen mit meinen Geräten & ohne Einschränkungen</label>
    <div class="ex-grid" id="grid"></div>`);
  const grid = main.querySelector('#grid');
  const draw = () => {
    const q = state.q.toLowerCase();
    const list = cache.filter((e) => (!state.cat || e.cat === state.cat) && (!state.mine || e.suitable) && (!q || (e.name + ' ' + e.primary.join(' ')).toLowerCase().includes(q)));
    grid.innerHTML = list.length ? list.map((e) => String(html`<div class="ex-card ${e.suitable ? '' : 'unsuitable'}" data-id="${e.id}" role="button" tabindex="0">
      <div class="thumb">${raw(figureThumb(e.anim, e.prop))}</div>
      <div class="body"><div class="name">${e.name}</div><div class="tiny muted" style="margin-top:3px">${e.primary.join(', ')}</div>
        <div class="row" style="gap:6px;margin-top:6px"><span class="badge">${CAT_NAMES[e.cat]}</span><span class="badge">${LEVELS[e.level]}</span>${e.hasVideo ? raw('<span class="badge info" title="Video verfügbar">🎬</span>') : ''}</div></div></div>`)).join('')
      : '<div class="card empty" style="grid-column:1/-1">Keine passenden Übungen gefunden.</div>';
  };
  draw();
  main.querySelector('#q').addEventListener('input', (e) => { state.q = e.target.value; draw(); });
  main.querySelector('#mine').addEventListener('change', (e) => { state.mine = e.target.checked; draw(); });
  on(main, 'click', '[data-cat]', (e, b) => { state.cat = b.dataset.cat; main.querySelectorAll('[data-cat]').forEach((x) => x.classList.toggle('on', x === b)); draw(); });
  on(main, 'click', '[data-id]', (e, el) => { location.hash = `#/exercises/${el.dataset.id}`; });
  on(main, 'keydown', '[data-id]', (e, el) => { if (e.key === 'Enter') location.hash = `#/exercises/${el.dataset.id}`; });
}

function detailHtml(e) {
  const r = e.recommendation;
  return html`
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));align-items:start">
      <div>
        <div class="figure-wrap" id="fig"></div>
        <div class="row wrap" style="margin-top:8px;gap:8px"><button class="btn sm" data-toggle-anim>${ic('pause')} Pause</button>
          ${e.video ? html`<button class="btn sm primary" data-video>${ic('video')} Video ansehen</button>` : ''}
          <button class="btn sm ghost" data-video-edit>${ic(e.videoSource === 'user' ? 'edit' : 'plus')} ${e.videoSource === 'user' ? 'Mein Video ändern' : 'Eigenes Video verlinken'}</button></div>
        ${e.video ? html`<p class="tiny muted" style="margin:6px 0 0">${e.videoSource === 'user' ? 'Dein verlinktes Video' : 'Empfohlenes Video'}</p>` : html`<p class="tiny muted" style="margin:6px 0 0">Animierte Demo. Du kannst ein Video (YouTube, Vimeo, MP4) verlinken – es erscheint dann auch im Live-Training.</p>`}
        <div id="videoBox" style="margin-top:10px"></div>
      </div>
      <div>
        <div class="eyebrow">${CAT_NAMES[e.cat]} · ${LEVELS[e.level]}</div>
        <h1 style="font-size:1.5rem">${e.name}</h1>
        ${e.suitable ? '' : html`<p class="badge warn" style="margin-bottom:10px">Passt nicht zu deinen Geräten oder Einschränkungen</p>`}
        <div class="row wrap" style="margin-bottom:12px">${e.primary.map((m) => html`<span class="chip static on">${m}</span>`)}${e.secondary.map((m) => html`<span class="chip static">${m}</span>`)}</div>
        <div class="grid-3" style="gap:8px">
          <div class="card flat" style="padding:12px"><div class="kpi-label">Sätze × Wdh.</div><b>${repsLabel(r)}</b></div>
          <div class="card flat" style="padding:12px"><div class="kpi-label">Pause</div><b>${r.rest ? fmt.mins(r.rest) : '–'}</b></div>
          <div class="card flat" style="padding:12px"><div class="kpi-label">Gewicht</div><b>${r.weight ? fmt.kg(r.weight) : e.load === 'bw' ? 'Körpergewicht' : e.load === 'band' ? 'Band' : '–'}</b></div>
        </div>
        ${r.inPlan ? html`<p class="tiny" style="color:var(--accent);margin-top:6px">✓ In deinem Trainingsplan</p>` : ''}
        ${r.message ? html`<div class="suggestion" style="margin-top:10px"><span>🤖</span><div class="small">${r.message}</div></div>` : ''}
      </div>
    </div>
    <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr));margin-top:16px">
      <div class="card"><h3>Richtige Körperposition</h3><p class="small">${e.position}</p>
        <h3 style="margin-top:14px">Schritt für Schritt</h3><ol class="steps small">${e.steps.map((s) => html`<li>${s}</li>`)}</ol></div>
      <div class="card"><h3>⚠️ Häufige Fehler</h3><ul class="bullets bad small">${e.mistakes.map((m) => html`<li>${m}</li>`)}</ul>
        ${e.equip.length ? html`<h3 style="margin-top:14px">Benötigt</h3><p class="small muted">${e.equip.join(', ').replace(/_/g, ' ')}</p>` : html`<p class="small muted" style="margin-top:14px">Keine Geräte nötig.</p>`}</div>
    </div>
    ${e.alternatives.length ? html`<h3 style="margin-top:18px">Alternative Übungen</h3>
      <div class="ex-grid">${e.alternatives.map((a) => html`<div class="ex-card ${a.suitable ? '' : 'unsuitable'}" data-alt="${a.id}"><div class="thumb">${raw(figureThumb(a.anim))}</div><div class="body"><div class="name">${a.name}</div><div class="tiny muted">${LEVELS[a.level]}</div></div></div>`)}</div>` : ''}
    ${e.history.length ? html`<div class="card" style="margin-top:16px"><h3>Dein Verlauf</h3><div id="hist"></div>
      <div class="list small">${e.history.slice(0, 5).map((h) => html`<div class="list-item"><span class="muted">${fmt.date(h.date)}</span><span class="grow">${h.sets.map((s) => (s.duration_s ? fmt.mins(s.duration_s) : `${s.weight ? s.weight + ' kg × ' : ''}${s.reps}`)).join(' · ')}</span></div>`)}</div></div>` : ''}`;
}

async function detail(el, id, { inSheet = false, onSwap } = {}) {
  loading(el, 2);
  let e;
  try { e = await api.get(`/exercises/${id}`); } catch (err) { return errorBox(el, err); }
  mount(el, html`${detailHtml(e)}${onSwap && e.recommendation.inPlan ? html`<button class="btn block" data-swapplan style="margin-top:16px">${ic('swap')} Im Plan durch Alternative ersetzen</button>` : ''}`);
  const ctl = exerciseFigure(el.querySelector('#fig'), e.anim, e.prop);
  el.querySelector('[data-toggle-anim]').onclick = (ev) => { const p = ctl.toggle(); ev.currentTarget.innerHTML = `${p ? ic('pause') : ic('play')} ${p ? 'Pause' : 'Abspielen'}`; };
  el.querySelector('[data-video]')?.addEventListener('click', () => { el.querySelector('#videoBox').innerHTML = videoEmbed(e.video); });
  el.querySelector('[data-video-edit]').addEventListener('click', () => videoSheet(e, () => detail(el, id, { inSheet, onSwap })));
  const pts = e.history.filter((h) => h.best).map((h) => ({ x: h.date, y: h.best })).reverse();
  if (pts.length >= 2) lineChart(el.querySelector('#hist'), pts, { unit: 'kg (geschätztes 1RM)', height: 140 });
  el.querySelectorAll('[data-alt]').forEach((a) => a.addEventListener('click', () => {
    if (inSheet) detail(el, a.dataset.alt, { inSheet, onSwap });
    else location.hash = `#/exercises/${a.dataset.alt}`;
  }));
  el.querySelector('[data-swapplan]')?.addEventListener('click', () => swapInPlan(e, onSwap));
}

function videoSheet(e, after) {
  const s = sheet(`Video für ${e.name}`, html`<form id="vf">
    <p class="small muted">Füge einen Link zu einem Video ein, das die Übung gut zeigt – z. B. ein Tutorial auf YouTube oder Vimeo oder eine eigene Aufnahme (.mp4/.webm über https).</p>
    <label class="field"><span>Video-Link</span><input name="url" type="url" inputmode="url" placeholder="https://www.youtube.com/watch?v=…" value="${e.videoSource === 'user' ? e.video : ''}" autocomplete="off"></label>
    <div class="row" style="gap:8px">${e.videoSource === 'user' ? html`<button class="btn block" type="button" data-remove>${ic('trash')} Entfernen</button>` : ''}<button class="btn primary block" type="submit">Speichern</button></div>
    <div id="vprev" style="margin-top:12px"></div></form>`);
  const input = s.el.querySelector('[name=url]');
  const prev = () => { s.el.querySelector('#vprev').innerHTML = input.value ? videoEmbed(input.value) : ''; };
  input.addEventListener('change', prev); prev();
  const save = async (url) => {
    try {
      await api.put(`/exercises/${e.id}/video`, { url });
      s.close(); toast(url ? 'Video gespeichert' : 'Video entfernt'); after();
    } catch (err) { toast(err.message, 'err', 4000); }
  };
  s.el.querySelector('#vf').onsubmit = (ev) => { ev.preventDefault(); save(input.value.trim()); };
  s.el.querySelector('[data-remove]')?.addEventListener('click', () => save(''));
}

export async function swapInPlan(e, after) {
  const alts = await api.get(`/exercises/${e.id}/alternatives`);
  if (!alts.length) return toast('Keine passende Alternative für deine Geräte gefunden.', 'err');
  const s = sheet(`Alternative für ${e.name}`, html`<p class="muted small">Wähle eine Übung, die ${esc(e.name)} in deinem Plan ersetzt:</p>
    <div class="list">${alts.map((a) => html`<div class="ex-row" data-pick="${a.id}"><div class="mini">${raw(figureThumb(a.anim, a.prop))}</div><div style="flex:1"><b>${a.name}</b><div class="tiny muted">${LEVELS[a.level]} · ${a.primary.join(', ')}</div></div>${ic('chevron')}</div>`)}</div>`);
  on(s.el, 'click', '[data-pick]', async (ev, b) => {
    const to = alts.find((a) => a.id === b.dataset.pick);
    if (!(await confirmDialog('Übung ersetzen?', `„${e.name}“ wird in allen Trainingstagen durch „${to.name}“ ersetzt.`, 'Ersetzen'))) return;
    await api.post('/plan/swap', { from: e.id, to: to.id });
    s.close(); document.querySelector('.sheet-bg')?.remove();
    toast('Plan aktualisiert');
    after?.();
  });
}

export function showExercise(id, opts = {}) {
  const s = sheet('Übung', '<div id="exd"></div>', { wide: true });
  detail(s.el.querySelector('#exd'), id, { inSheet: true, ...opts });
  return s;
}
