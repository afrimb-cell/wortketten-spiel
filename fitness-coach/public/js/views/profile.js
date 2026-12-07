// Mein Profil: Angaben bearbeiten, Zielwerte, Konto, Daten & Integrationen
import { api, auth } from '../api.js';
import { html, mount, raw, fmt, ic, toast, loading, errorBox, on, sheet, confirmDialog } from '../ui.js';
import { STEPS, bindForm, missing, GOAL_OPTS, LEVEL_OPTS, JOB_OPTS, DIET_OPTS, DAY_SHORT } from './profileForm.js';
import { logout } from '../app.js';
import { remindersSheet } from './reminders.js';
import { reportSheet } from './report.js';

const label = (opts, v) => opts.find((o) => String(o[0]) === String(v))?.[2] ?? '–';

export async function render(main, params, ctx) {
  loading(main, 3);
  let p, t, me;
  try {
    let prof;
    [prof, me] = await Promise.all([api.get('/profile'), api.get('/me')]);
    p = prof.profile; t = prof.targets;
  } catch (e) { return errorBox(main, e, () => render(main, params, ctx)); }
  const meta = ctx.meta || {};
  const names = (list, ids) => (ids || []).map((id) => list?.find((x) => x.id === id)?.name || id).join(', ') || 'Keine';

  const summary = {
    basis: `${p.name || '–'} · ${p.age} Jahre · ${{ m: 'männlich', w: 'weiblich', d: 'divers' }[p.sex] || ''}`,
    koerper: `${fmt.n(p.height)} cm · ${fmt.n(p.weight, 1)} kg${p.target_weight ? ` → ${fmt.n(p.target_weight, 1)} kg` : ''}${p.bodyFat ? ` · ${fmt.n(p.bodyFat, 1)} % KFA` : ''}`,
    ziel: label(GOAL_OPTS, p.goal),
    level: label(LEVEL_OPTS, p.level),
    alltag: `${p.job ? p.job + ' · ' : ''}${label(JOB_OPTS, p.job_activity)}${p.daily_steps ? ` · ${fmt.n(p.daily_steps)} Schritte` : ''}`,
    zeit: `${p.days_per_week}× pro Woche à ${p.session_minutes} Min.${p.training_days?.length ? ` · ${p.training_days.map((d) => DAY_SHORT[d]).join(', ')}` : ''}`,
    ort: p.location === 'gym' ? 'Fitnessstudio' : `Zuhause · ${names(meta.equipment, p.equipment)}`,
    verletzungen: `${names(meta.injuries, p.injuries)}${p.injury_notes ? ` · ${p.injury_notes}` : ''}`,
    ernaehrung: `${label(DIET_OPTS, p.diet)} · Allergien: ${names(meta.allergens, p.allergies)}${p.dislikes?.length ? ` · ohne ${p.dislikes.join(', ')}` : ''}`,
  };

  mount(main, html`
    <div class="page-head"><div><div class="eyebrow">Mein Profil</div><h1>${p.name || me.user.name}</h1><p class="small muted" style="margin:2px 0 0">${me.user.email}</p></div></div>

    <div class="card accent">
      <div class="card-title"><h3>${ic('fire')} Deine Zielwerte</h3><span class="tiny muted">automatisch berechnet</span></div>
      <div class="grid-4">
        <div><div class="kpi-label">Kalorien</div><b class="num" style="font-size:1.3rem">${fmt.n(t.kcal)}</b> <span class="tiny muted">kcal</span></div>
        <div><div class="kpi-label">Eiweiss</div><b class="num" style="font-size:1.3rem">${t.protein}</b> <span class="tiny muted">g</span></div>
        <div><div class="kpi-label">Kohlenhydrate</div><b class="num" style="font-size:1.3rem">${t.carbs}</b> <span class="tiny muted">g</span></div>
        <div><div class="kpi-label">Fett</div><b class="num" style="font-size:1.3rem">${t.fat}</b> <span class="tiny muted">g</span></div>
      </div>
      <p class="tiny muted" style="margin:12px 0 0">Grundumsatz ${fmt.n(t.bmr)} kcal · Aktivitätsfaktor ${fmt.n(t.activityFactor, 2)} · Gesamtumsatz ${fmt.n(t.tdee)} kcal · BMI ${fmt.n(t.bmi, 1)} · Wasser ${fmt.n(t.water / 1000, 1)} l
        ${p.kcal_adjust ? ` · KI-Anpassung ${p.kcal_adjust > 0 ? '+' : ''}${p.kcal_adjust} kcal` : ''}. Berechnet mit ${fmt.n(t.basedOnWeight, 1)} kg.</p>
    </div>

    <h2 style="margin-top:22px">Deine Angaben</h2>
    <p class="small muted">Änderungen an Ziel, Zeit, Ort, Geräten oder Verletzungen passen deinen Trainingsplan automatisch an. Ernährungsangaben aktualisieren den Ernährungsplan.</p>
    <div class="card"><div class="list">${STEPS.map((s) => html`<div class="list-item" data-edit="${s.id}" style="cursor:pointer" role="button" tabindex="0">
      <div class="grow" style="min-width:0"><b>${s.title.replace(/\?$/, '')}</b><div class="tiny muted ellipsis">${summary[s.id]}</div></div>${ic('edit')}</div>`)}</div></div>

    <h2 style="margin-top:22px">Konto & Daten</h2>
    <div class="card"><div class="list">
      <div class="list-item" data-reminders style="cursor:pointer"><div class="grow"><b>Erinnerungen & Kalender</b><div class="tiny muted">Trainings und Check-in im Handy-Kalender mit Wecker</div></div>${ic('calendar')}</div>
      <div class="list-item" data-report style="cursor:pointer"><div class="grow"><b>Wochenbericht per E-Mail</b><div class="tiny muted">Jeden Montag deine Bilanz und Ziele im Postfach</div></div>${ic('mail')}</div>
      <div class="list-item" data-pw style="cursor:pointer"><div class="grow"><b>Passwort ändern</b><div class="tiny muted">Meldet alle anderen Geräte ab</div></div>${ic('chevron')}</div>
      <div class="list-item" data-export style="cursor:pointer"><div class="grow"><b>Daten exportieren</b><div class="tiny muted">Alle deine Daten als JSON-Datei</div></div>${ic('download')}</div>
      <div class="list-item" data-health style="cursor:pointer"><div class="grow"><b>Apple Health / Watch & Google Fit</b><div class="tiny muted">Schnittstelle für Gewicht & Körperfett</div></div>${ic('chevron')}</div>
      <div class="list-item" data-logout style="cursor:pointer"><div class="grow"><b>Abmelden</b></div>${ic('logout')}</div>
      <div class="list-item" data-delete style="cursor:pointer;color:var(--danger)"><div class="grow"><b>Konto löschen</b><div class="tiny muted">Alle Daten werden unwiderruflich entfernt</div></div>${ic('trash')}</div>
    </div></div>
    <p class="tiny muted" style="margin-top:16px">KI-Coach: ${me.ai ? 'KI-Modus aktiv' : 'Basis-Modus (regelbasiert)'} · Deine Daten werden verschlüsselt übertragen und nur für dein Coaching verwendet. Die App ersetzt keine ärztliche Beratung.</p>`);

  const openEdit = (id) => editSheet(STEPS.find((s) => s.id === id), p, meta, () => render(main, params, ctx));
  on(main, 'click', '[data-edit]', (e, el) => openEdit(el.dataset.edit));
  on(main, 'keydown', '[data-edit]', (e, el) => { if (e.key === 'Enter') openEdit(el.dataset.edit); });
  on(main, 'click', '[data-pw]', passwordSheet);
  on(main, 'click', '[data-reminders]', remindersSheet);
  on(main, 'click', '[data-report]', reportSheet);
  on(main, 'click', '[data-export]', exportData);
  on(main, 'click', '[data-health]', healthSheet);
  on(main, 'click', '[data-logout]', async () => { if (await confirmDialog('Abmelden?', 'Du kannst dich jederzeit wieder anmelden.', 'Abmelden')) logout(); });
  on(main, 'click', '[data-delete]', deleteSheet);
}

function editSheet(step, profile, meta, after) {
  const p = structuredClone(profile);
  const s = sheet(step.title, html`<p class="small muted">${step.sub}</p><div id="body"></div><div class="error-msg" id="err"></div>
    <button class="btn primary block lg" data-save style="margin-top:12px">Speichern</button>`);
  const body = s.el.querySelector('#body');
  const draw = () => mount(body, step.render(p, meta));
  bindForm(body, p, draw);
  draw();
  s.el.querySelector('[data-save]').onclick = async (e) => {
    const err = s.el.querySelector('#err');
    if (missing(step, p).length) { err.textContent = 'Bitte fülle alle Pflichtfelder aus.'; return; }
    if (step.id === 'zeit' && p.training_days?.length && p.training_days.length !== p.days_per_week) {
      err.textContent = `Bitte genau ${p.days_per_week} Trainingstage wählen – oder keine.`; return;
    }
    e.target.disabled = true; e.target.textContent = 'Wird gespeichert …';
    try {
      const r = await api.put('/profile', { ...p, training_days: p.training_days?.length ? p.training_days : null });
      s.close();
      const parts = ['Profil gespeichert'];
      if (r.planUpdated) parts.push('Trainingsplan angepasst');
      if (r.mealUpdated) parts.push('Ernährungsplan aktualisiert');
      toast(parts.join(' · '), 'ok', 3500);
      after();
    } catch (ex) { err.textContent = ex.message; e.target.disabled = false; e.target.textContent = 'Speichern'; }
  };
}

function passwordSheet() {
  const s = sheet('Passwort ändern', html`<form id="pw">
    <label class="field"><span>Aktuelles Passwort</span><input type="password" name="current" autocomplete="current-password" required></label>
    <label class="field"><span>Neues Passwort (mind. 8 Zeichen)</span><input type="password" name="next" autocomplete="new-password" minlength="8" required></label>
    <button class="btn primary block" type="submit">Ändern</button></form>`);
  s.el.querySelector('#pw').onsubmit = async (e) => {
    e.preventDefault();
    try { await api.post('/auth/password', Object.fromEntries(new FormData(e.target))); s.close(); toast('Passwort geändert ✓'); } catch (err) { toast(err.message, 'err'); }
  };
}

async function exportData() {
  try {
    const r = await fetch('/api/export', { headers: { Authorization: `Bearer ${auth.token}` } });
    if (!r.ok) throw new Error('Export fehlgeschlagen');
    const blob = await r.blob();
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `fitness-coach-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  } catch (e) { toast(e.message, 'err'); }
}

function healthSheet() {
  sheet('Apple Health, Watch & Google Fit', html`
    <p class="small">Die App besitzt eine Schnittstelle, über die Gewicht und Körperfett automatisch importiert werden können – z. B. über die iOS-App <b>Kurzbefehle</b> (Automation „Täglich“ → „Health-Messwerte abrufen“ → „Inhalte von URL abrufen“).</p>
    <div class="card flat small" style="margin:12px 0"><b>POST</b> <code>${location.origin}/api/integrations/health</code><br>
      Header: <code>Authorization: Bearer &lt;dein Token&gt;</code><br>
      Body: <code>{"source":"apple_health","samples":[{"date":"2026-01-15","weight":78.4,"body_fat":18.2}]}</code></div>
    <button class="btn block" data-token>${ic('download')} Token in Zwischenablage kopieren</button>
    <p class="tiny muted" style="margin-top:10px">Behandle den Token wie ein Passwort. Er wird ungültig, wenn du dich abmeldest oder das Passwort änderst. Eine native App mit direkter HealthKit-/Watch-Anbindung ist als nächster Ausbauschritt vorbereitet.</p>`)
    .el.querySelector('[data-token]').onclick = async () => {
      try { await navigator.clipboard.writeText(auth.token); toast('Token kopiert'); } catch { toast('Kopieren nicht möglich', 'err'); }
    };
}

function deleteSheet() {
  const s = sheet('Konto löschen', html`<form id="del">
    <p class="small">Dein Konto mit allen Trainings, Check-ins, Ernährungseinträgen und Plänen wird <b>unwiderruflich</b> gelöscht.</p>
    <label class="field"><span>Passwort zur Bestätigung</span><input type="password" name="password" autocomplete="current-password" required></label>
    <button class="btn danger block" type="submit">Endgültig löschen</button></form>`);
  s.el.querySelector('#del').onsubmit = async (e) => {
    e.preventDefault();
    try {
      await api.del('/account', Object.fromEntries(new FormData(e.target)));
      s.close(); auth.set(null); toast('Konto gelöscht');
      location.hash = '#/'; location.reload();
    } catch (err) { toast(err.message, 'err'); }
  };
}
export { raw };
