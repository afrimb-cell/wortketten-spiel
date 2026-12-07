// Live-Training: Trainer-Modus mit Sätzen, Gewichten, Pausentimer und Speicherung
import { api, newClientId } from '../api.js';
import { html, mount, raw, fmt, ic, toast, sheet, on, repsLabel, confirmDialog, beep, vibrate, today, esc } from '../ui.js';
import { exerciseFigure, figureThumb, videoEmbed } from '../figure.js';

const STORE = 'fc_live';

export async function render(main, dow) {
  let data;
  try { data = await api.get(`/workout/prepare?dow=${dow}`); } catch (e) {
    toast(e.message, 'err'); location.hash = '#/training'; return;
  }
  const day = data.day;
  const key = `${day.key}|${today()}`;
  let s = JSON.parse(localStorage.getItem(STORE) || 'null');
  if (!s || s.key !== key) {
    s = {
      key, startedAt: new Date().toISOString(), phase: 'warmup', idx: 0, warmIdx: 0,
      exercises: day.exercises.map((e) => ({
        ...e,
        sets: Array.from({ length: e.sets }, () => ({
          weight: e.suggestion?.weight ?? e.weight ?? '', reps: e.repsMax ? (e.suggestion?.repsTarget ?? e.repsMin) : '',
          duration_s: e.durationS ? (e.suggestion?.durationS ?? e.durationS) : null, done: false,
        })),
      })),
    };
  }
  const save = () => localStorage.setItem(STORE, JSON.stringify(s));
  save();

  // Overlay ausserhalb von main (Vollbild)
  const root = document.createElement('div');
  root.className = 'live';
  document.body.appendChild(root);
  document.body.style.overflow = 'hidden';
  let wake = null;
  try { wake = await navigator.wakeLock?.request('screen'); } catch { /* optional */ }
  let timer = null; // Pausentimer
  let work = null; // Zeit-Übung Timer
  let fig = null;

  const close = () => {
    clearInterval(timer?.int); clearInterval(work?.int);
    root.remove(); document.body.style.overflow = '';
    try { wake?.release(); } catch { /* ignore */ }
  };

  const totalSteps = s.exercises.length + 2;
  const curStep = () => (s.phase === 'warmup' ? 0 : s.phase === 'main' ? s.idx + 1 : totalSteps - 1);

  function top(title) {
    return html`<div class="live-top">
      <button class="icon-btn" data-exit aria-label="Training verlassen">${ic('x')}</button>
      <div style="flex:1;min-width:0"><div class="tiny muted">${day.title}</div><b class="ellipsis" style="display:block">${title}</b></div>
      <span class="badge num" id="clock">0:00</span></div>
      <div style="padding:8px 14px 0;max-width:720px;margin:0 auto;width:100%"><div class="progress-dots">${Array.from({ length: totalSteps }, (_, i) => raw(`<i class="${i < curStep() ? 'done' : i === curStep() ? 'cur' : ''}"></i>`))}</div></div>`;
  }

  function draw() {
    clearInterval(work?.int); work = null;
    if (s.phase === 'warmup') return drawRoutine('Aufwärmen', day.warmup, 'warmIdx', () => { s.phase = 'main'; s.idx = 0; });
    if (s.phase === 'cooldown') return drawRoutine('Dehnen & Cool-down', day.cooldown, 'coolIdx', () => { s.phase = 'finish'; });
    if (s.phase === 'finish') return drawFinish();
    drawExercise();
  }

  function drawRoutine(title, items, idxKey, next) {
    s[idxKey] ||= 0;
    const i = Math.min(s[idxKey], items.length - 1);
    const it = items[i];
    mount(root, html`${top(title)}
      <div class="live-body">
        <div class="figure-wrap" id="fig"></div>
        <h2 style="margin-top:14px">${it.name}</h2>
        <p class="muted">${it.text}</p>
        <div class="center" style="margin:16px 0"><div class="kpi num" id="rt">${fmt.dur(it.duration)}</div>
          <button class="btn primary" data-rt>${ic('play')} Timer starten</button></div>
        <div class="list small">${items.map((x, j) => html`<div class="list-item" style="opacity:${j < i ? 0.45 : 1}"><span>${j < i ? '✓' : j + 1}</span><span class="grow">${x.name}</span><span class="muted">${fmt.mins(x.duration)}</span></div>`)}</div>
      </div>
      <div class="live-foot"><div class="row"><button class="btn" data-skip-all>Überspringen</button><button class="btn primary block" data-next-r>${i < items.length - 1 ? 'Nächste Übung' : 'Weiter'}</button></div></div>`);
    fig = exerciseFigure(root.querySelector('#fig'), it.anim, null);
    root.querySelector('[data-rt]').onclick = (e) => {
      if (work) return;
      let left = it.duration;
      e.currentTarget.disabled = true;
      work = { int: setInterval(() => {
        left--; root.querySelector('#rt').textContent = fmt.dur(left);
        if (left <= 0) { clearInterval(work.int); work = null; beep(); vibrate([80, 40, 80]); advance(); }
      }, 1000) };
    };
    const advance = () => { if (s[idxKey] < items.length - 1) s[idxKey]++; else next(); save(); draw(); };
    root.querySelector('[data-next-r]').onclick = advance;
    root.querySelector('[data-skip-all]').onclick = () => { next(); save(); draw(); };
  }

  function drawExercise() {
    const e = s.exercises[s.idx];
    const next = s.exercises[s.idx + 1];
    const timeBased = !e.repsMax;
    const sug = e.suggestion;
    mount(root, html`${top(`${s.idx + 1}/${s.exercises.length} · ${e.name}`)}
      <div class="live-body">
        <div class="figure-wrap" id="fig"></div>
        <div class="row" style="margin-top:12px;align-items:flex-start">
          <div style="flex:1"><h2 style="margin:0">${e.name}</h2><div class="muted small">${e.primary?.join(', ')}</div></div>
          <button class="icon-btn" data-info aria-label="Anleitung">${ic('info')}</button>
        </div>
        <div class="row wrap" style="margin:10px 0">
          <span class="chip static on">${repsLabel(e)}</span>
          ${e.rest ? html`<span class="chip static">${ic('timer')} Pause ${fmt.mins(e.rest)}</span>` : ''}
          ${e.last ? html`<span class="chip static">Letztes Mal: ${e.last.map((x) => (x.duration_s ? fmt.mins(x.duration_s) : `${x.weight ? x.weight + '×' : ''}${x.reps}`)).join(', ')}</span>` : ''}
        </div>
        ${sug?.message ? html`<div class="suggestion ${sug.status}"><span>🤖</span><div>${sug.message}</div></div>` : ''}
        ${e.notes ? html`<p class="small muted" style="margin-top:8px">${e.notes}</p>` : ''}
        <table class="set-table" style="margin-top:12px">
          <thead><tr><th>Satz</th>${timeBased ? raw('<th>Dauer</th>') : raw(`<th>${e.load === 'bw' || e.load === 'band' ? 'Zusatz kg' : 'Gewicht kg'}</th><th>Wdh.</th>`)}<th></th></tr></thead>
          <tbody>${e.sets.map((st, i) => html`<tr class="${st.done ? 'done' : ''}">
            <td class="num" style="width:44px;text-align:center"><b>${i + 1}</b></td>
            ${timeBased ? html`<td><button class="btn block" data-worktimer="${i}">${ic('timer')} ${fmt.dur(st.duration_s || 0)}</button></td>`
              : html`<td><input type="number" inputmode="decimal" step="0.5" min="0" data-w="${i}" value="${st.weight}" aria-label="Gewicht Satz ${i + 1}"></td>
                <td><input type="number" inputmode="numeric" min="0" data-r="${i}" value="${st.reps}" aria-label="Wiederholungen Satz ${i + 1}"></td>`}
            <td style="width:52px"><button class="set-check ${st.done ? 'on' : ''}" data-done="${i}" aria-label="Satz ${i + 1} erledigt">${ic('check')}</button></td></tr>`)}</tbody>
        </table>
        <div class="row" style="margin-top:8px"><button class="btn sm ghost" data-addset>${ic('plus')} Satz</button><span class="spacer"></span><button class="btn sm" data-hard>😓 Zu schwer / Alternative</button></div>
        ${next ? html`<div class="card flat row" style="margin-top:16px;gap:12px"><div style="width:64px;height:48px;border-radius:10px;overflow:hidden">${raw(figureThumb(next.anim, next.prop))}</div><div><div class="tiny muted">Als Nächstes</div><b>${next.name}</b><div class="tiny muted">${repsLabel(next)}</div></div></div>` : html`<div class="card flat" style="margin-top:16px"><div class="tiny muted">Als Nächstes</div><b>Dehnen & Cool-down</b></div>`}
      </div>
      <div class="live-foot"><div class="row">
        <button class="btn" data-prev ${s.idx === 0 ? 'disabled' : ''} aria-label="Vorherige Übung">${ic('back')}</button>
        <button class="btn primary block lg" data-next>${s.idx < s.exercises.length - 1 ? 'Nächste Übung' : 'Zum Cool-down'}</button>
      </div></div>`);
    fig = exerciseFigure(root.querySelector('#fig'), e.anim, e.prop);
  }

  function drawFinish() {
    const done = s.exercises.reduce((a, e) => a + e.sets.filter((x) => x.done).length, 0);
    const vol = s.exercises.reduce((a, e) => a + e.sets.filter((x) => x.done).reduce((b, x) => b + (Number(x.weight) || 0) * (Number(x.reps) || 0), 0), 0);
    const mins = Math.round((Date.now() - new Date(s.startedAt).getTime()) / 60000);
    mount(root, html`${top('Training abschliessen')}
      <div class="live-body">
        <div class="center" style="padding:16px 0"><div style="font-size:3rem">🏆</div><h1>Stark gemacht!</h1><p class="muted">Du hast „${day.title}“ abgeschlossen.</p></div>
        <div class="grid-3"><div class="card center"><div class="kpi">${mins}</div><div class="kpi-label">Minuten</div></div>
          <div class="card center"><div class="kpi">${done}</div><div class="kpi-label">Sätze</div></div>
          <div class="card center"><div class="kpi">${fmt.n(vol)}</div><div class="kpi-label">kg Volumen</div></div></div>
        <label class="field" style="margin-top:18px"><span>Wie hat sich das Training angefühlt?</span></label>
        <div class="chips" id="rating">${[['1', '😫 Sehr schwer'], ['2', '😓 Schwer'], ['3', '🙂 Gut'], ['4', '💪 Stark'], ['5', '🔥 Top']].map(([v, t]) => html`<button class="chip ${String(s.rating) === v ? 'on' : ''}" data-rate="${v}">${t}</button>`)}</div>
        <label class="field" style="margin-top:16px"><span>Notizen (optional)</span><textarea id="notes" maxlength="1000" placeholder="z. B. Schulter fühlte sich gut an">${s.notes || ''}</textarea></label>
      </div>
      <div class="live-foot"><div class="row"><button class="btn" data-back-main>${ic('back')}</button><button class="btn primary block lg" data-save>Training speichern</button></div></div>`);
  }

  // ---------- Pausentimer ----------
  function startRest(sec) {
    if (!sec) return;
    stopRest();
    const end = Date.now() + sec * 1000;
    const el = document.createElement('div');
    el.className = 'timer';
    el.setAttribute('role', 'timer');
    el.innerHTML = `<div><div class="tiny muted">Pause</div><div class="t num">${fmt.dur(sec)}</div></div><div class="row" style="gap:6px"><button class="btn sm" data-add>+15 s</button><button class="btn sm primary" data-skip>Weiter</button></div>`;
    document.body.appendChild(el);
    timer = { el, end, int: null };
    const tick = () => {
      const left = Math.ceil((timer.end - Date.now()) / 1000);
      el.querySelector('.t').textContent = fmt.dur(left);
      if (left === 3 || left === 2 || left === 1) beep(660, 0.08);
      if (left <= 0) { beep(990, 0.3); vibrate([120, 60, 120]); stopRest(); toast('Pause vorbei – nächster Satz! 💪'); }
    };
    timer.int = setInterval(tick, 250);
    el.querySelector('[data-add]').onclick = () => { timer.end += 15000; tick(); };
    el.querySelector('[data-skip]').onclick = stopRest;
  }
  function stopRest() { if (timer) { clearInterval(timer.int); timer.el.remove(); timer = null; } }

  // ---------- Events ----------
  on(root, 'input', '[data-w],[data-r]', (ev, inp) => {
    const e = s.exercises[s.idx];
    const i = Number(inp.dataset.w ?? inp.dataset.r);
    if (inp.dataset.w != null) {
      e.sets[i].weight = inp.value;
      // Gewicht in folgende, noch offene Sätze übernehmen
      for (let j = i + 1; j < e.sets.length; j++) if (!e.sets[j].done) { e.sets[j].weight = inp.value; const x = root.querySelector(`[data-w="${j}"]`); if (x) x.value = inp.value; }
    } else e.sets[i].reps = inp.value;
    save();
  });
  on(root, 'click', '[data-done]', (ev, b) => {
    const e = s.exercises[s.idx];
    const i = Number(b.dataset.done);
    const st = e.sets[i];
    st.done = !st.done;
    if (st.done) {
      if (e.repsMax && (st.reps === '' || st.reps == null)) st.reps = e.repsMin;
      vibrate(25);
      const allDone = e.sets.every((x) => x.done);
      if (!allDone) startRest(e.rest);
      else if (s.idx < s.exercises.length - 1) { startRest(e.rest); toast('Übung abgeschlossen ✓'); }
    }
    save();
    b.classList.toggle('on', st.done);
    b.closest('tr').classList.toggle('done', st.done);
  });
  on(root, 'click', '[data-worktimer]', (ev, b) => {
    const e = s.exercises[s.idx];
    const i = Number(b.dataset.worktimer);
    const st = e.sets[i];
    if (work) { clearInterval(work.int); st.duration_s = Math.max(1, Math.round((Date.now() - work.t0) / 1000)); work = null; st.done = true; save(); draw(); if (e.sets.some((x) => !x.done)) startRest(e.rest); return; }
    let left = st.duration_s || 60;
    const total = left;
    b.classList.add('primary');
    work = { t0: Date.now(), int: setInterval(() => {
      left--;
      b.innerHTML = `${ic('pause')} ${fmt.dur(left)} – Stopp`;
      if (left <= 0) {
        clearInterval(work.int); work = null; st.done = true; st.duration_s = total; beep(990, 0.3); vibrate([120, 60, 120]); save(); draw();
        if (e.sets.some((x) => !x.done)) startRest(e.rest);
      }
    }, 1000) };
  });
  on(root, 'click', '[data-addset]', () => {
    const e = s.exercises[s.idx];
    const last = e.sets.at(-1) || {};
    e.sets.push({ weight: last.weight ?? '', reps: last.reps ?? '', duration_s: last.duration_s ?? null, done: false });
    save(); draw();
  });
  on(root, 'click', '[data-next]', () => {
    stopRest();
    if (s.idx < s.exercises.length - 1) s.idx++;
    else s.phase = 'cooldown';
    save(); draw(); root.querySelector('.live-body')?.scrollTo(0, 0);
  });
  on(root, 'click', '[data-prev]', () => { if (s.idx > 0) { s.idx--; save(); draw(); } });
  on(root, 'click', '[data-back-main]', () => { s.phase = 'main'; s.idx = s.exercises.length - 1; save(); draw(); });
  on(root, 'click', '[data-info]', () => {
    const e = s.exercises[s.idx];
    sheet(e.name, html`${e.video ? raw(videoEmbed(e.video)) : ''}<h3>Körperposition</h3><p class="small">${e.position}</p><h3>Ausführung</h3><ol class="steps small">${e.steps.map((x) => html`<li>${x}</li>`)}</ol><h3>Häufige Fehler</h3><ul class="bullets bad small">${e.mistakes.map((x) => html`<li>${x}</li>`)}</ul>`);
  });
  on(root, 'click', '[data-hard]', async () => {
    const e = s.exercises[s.idx];
    const alts = await api.get(`/exercises/${e.exerciseId}/alternatives?easier=1`).catch(() => []);
    if (!alts.length) return toast('Keine Alternative verfügbar – reduziere das Gewicht oder die Wiederholungen.');
    const sh = sheet('Alternative wählen', html`<p class="small muted">Kein Problem! Diese Übungen trainieren dieselben Muskeln und passen zu deinen Geräten:</p>
      <div class="list">${alts.map((a) => html`<div class="ex-row" data-alt="${a.id}"><div class="mini">${raw(figureThumb(a.anim, a.prop))}</div><div style="flex:1"><b>${a.name}</b><div class="tiny muted">${['', 'Anfänger', 'Fortgeschritten', 'Profi'][a.level]}</div></div>${ic('chevron')}</div>`)}</div>
      <label class="row small" style="margin-top:12px;gap:8px"><input type="checkbox" id="perm" style="width:20px;height:20px;min-height:20px"> Auch dauerhaft im Trainingsplan ersetzen</label>`);
    on(sh.el, 'click', '[data-alt]', async (ev, b) => {
      const perm = sh.el.querySelector('#perm').checked;
      const ex = await api.get(`/exercises/${b.dataset.alt}`);
      const r = ex.recommendation;
      s.exercises[s.idx] = {
        ...e, exerciseId: ex.id, name: ex.name, anim: ex.anim, prop: ex.prop, primary: ex.primary, steps: ex.steps, position: ex.position, mistakes: ex.mistakes, video: ex.video,
        load: ex.load, repsMin: e.repsMin ?? r.repsMin, repsMax: e.repsMax ?? r.repsMax, durationS: ex.load === 'time' ? (e.durationS || 30) : null,
        suggestion: { message: `Alternative zu ${e.name}. Wähle ein Gewicht, mit dem du saubere Wiederholungen schaffst.`, status: 'new' }, last: null,
        sets: e.sets.map((x) => (x.done ? x : { weight: '', reps: e.repsMin ?? '', duration_s: ex.load === 'time' ? 30 : null, done: false })),
        replaced: e.exerciseId,
      };
      if (perm) await api.post('/plan/swap', { from: e.exerciseId, to: ex.id }).catch((err) => toast(err.message, 'err'));
      save(); sh.close(); draw();
      toast(`${ex.name} übernommen`);
    });
  });
  on(root, 'click', '[data-rate]', (ev, b) => { s.rating = Number(b.dataset.rate); save(); root.querySelectorAll('[data-rate]').forEach((x) => x.classList.toggle('on', x === b)); });
  on(root, 'input', '#notes', (ev, t) => { s.notes = t.value; save(); });
  on(root, 'click', '[data-exit]', async () => {
    const any = s.exercises.some((e) => e.sets.some((x) => x.done));
    if (any && !(await confirmDialog('Training unterbrechen?', 'Dein Fortschritt bleibt gespeichert. Du kannst das Training heute später fortsetzen.', 'Unterbrechen'))) return;
    close();
    location.hash = '#/training';
  });
  on(root, 'click', '[data-save]', async (ev, b) => {
    b.disabled = true; b.textContent = 'Wird gespeichert …';
    // Bei einem unvollständigen Satz zählt, was eingetragen und abgehakt wurde
    const exercises = s.exercises.map((e) => ({
      exerciseId: e.exerciseId,
      sets: e.sets.filter((x) => x.done).map((x) => ({
        weight: x.weight === '' ? null : Number(x.weight), reps: e.repsMax ? Number(x.reps) || 0 : null,
        duration_s: e.repsMax ? null : x.duration_s, target_reps: e.repsMin, target_weight: e.suggestion?.weight ?? null, completed: true,
      })),
    })).filter((e) => e.sets.length);
    if (!exercises.length) { toast('Bitte mindestens einen Satz abhaken.', 'err'); b.disabled = false; b.textContent = 'Training speichern'; return; }
    s.clientId ||= newClientId(); save(); // gleiche ID bei erneutem Senden → kein Duplikat
    try {
      const r = await api.post('/workouts', {
        client_id: s.clientId, day_key: day.key, title: day.title, date: today(), planId: data.planId, started_at: s.startedAt, finished_at: new Date().toISOString(),
        duration_min: Math.max(1, Math.round((Date.now() - new Date(s.startedAt).getTime()) / 60000)), rating: s.rating || null, notes: s.notes || '', exercises,
      });
      localStorage.removeItem(STORE);
      close();
      const goals = (r.insights || []).filter((i) => i.type === 'goal');
      if (r.queued) toast('📡 Offline gespeichert – wird automatisch hochgeladen, sobald du wieder Netz hast.', 'ok', 5000);
      else toast(goals.length ? goals[0].message : 'Training gespeichert 💪', 'ok', 4000);
      location.hash = '#/dashboard';
    } catch (err) {
      toast(err.message, 'err'); b.disabled = false; b.textContent = 'Training speichern';
    }
  });

  const clockInt = setInterval(() => {
    const c = root.querySelector('#clock');
    if (!root.isConnected) return clearInterval(clockInt);
    if (c) c.textContent = fmt.dur((Date.now() - new Date(s.startedAt).getTime()) / 1000);
  }, 1000);

  draw();
  mount(main, html`<div class="card empty"><p>Live-Training läuft …</p><a class="btn" href="#/training">Zurück zum Training</a></div>`);
  return () => { clearInterval(clockInt); stopRest(); close(); };
}
export { esc };
