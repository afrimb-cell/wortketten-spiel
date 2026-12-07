// Erinnerungen über den Handy-Kalender (Abo-Link mit Weckern)
import { API_BASE } from '../config.js';
import { api, auth } from '../api.js';
import { html, sheet, toast, ic, confirmDialog, on } from '../ui.js';

const DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const ALARMS = [[0, 'Keine'], [10, '10 Min. vorher'], [15, '15 Min. vorher'], [30, '30 Min. vorher'], [60, '1 Std. vorher'], [120, '2 Std. vorher']];
const isApple = () => /iPhone|iPad|Macintosh/.test(navigator.userAgent);

export async function remindersSheet() {
  let data;
  try { data = await api.get('/reminders'); } catch (e) { return toast(e.message, 'err'); }
  const s = sheet('Erinnerungen & Kalender', '<div id="rem"></div>');
  const root = s.el.querySelector('#rem');

  const draw = () => {
    const st = data.settings, url = data.calendarUrl;
    root.innerHTML = String(html`
      <p class="small muted">Dein Trainingsplan landet als Termine in deinem Handy-Kalender – mit Erinnerung vor jedem Training. Das funktioniert auch, wenn die App geschlossen ist, und passt sich automatisch an, wenn sich dein Plan ändert.</p>
      <form id="remForm">
        <div class="grid-2">
          <label class="field"><span>Trainingszeit</span><input type="time" name="trainingTime" value="${st.trainingTime}" required></label>
          <label class="field"><span>Erinnerung</span><select name="alarmMinutes">${ALARMS.map(([v, t]) => html`<option value="${v}" ${v === st.alarmMinutes ? 'selected' : ''}>${t}</option>`)}</select></label>
        </div>
        <label class="row small" style="gap:8px;margin:4px 0 10px;cursor:pointer"><input type="checkbox" name="checkin" ${st.checkin ? 'checked' : ''} style="width:20px;height:20px;min-height:20px"> Wöchentlicher Check-in (Gewicht & Taille)</label>
        <div class="grid-2" id="ckRow" style="${st.checkin ? '' : 'display:none'}">
          <label class="field"><span>Check-in-Tag</span><select name="checkinDow">${DAYS.map((d, i) => html`<option value="${i}" ${i === st.checkinDow ? 'selected' : ''}>${d}</option>`)}</select></label>
          <label class="field"><span>Uhrzeit</span><input type="time" name="checkinTime" value="${st.checkinTime}"></label>
        </div>
        <button class="btn block" type="submit">${ic('check')} Einstellungen speichern</button>
      </form>

      <h3 style="margin-top:20px">${ic('calendar')} Kalender-Abo</h3>
      ${url ? html`
        <a class="btn primary block lg" href="${url.replace(/^https?:/, 'webcal:')}">${ic('calendar')} Im Kalender abonnieren</a>
        <div class="row" style="margin-top:8px;gap:8px"><button class="btn block" data-copy>${ic('send')} Link kopieren</button><button class="btn block" data-file>${ic('download')} Als Datei</button></div>
        <details class="small" style="margin-top:12px" ${isApple() ? '' : 'open'}><summary style="cursor:pointer">So geht’s auf Android / Google Kalender</summary>
          <ol class="steps small" style="margin-top:8px"><li>Link kopieren.</li><li>Am Computer calendar.google.com öffnen → „Weitere Kalender“ → „Per URL“.</li><li>Link einfügen – der Kalender erscheint danach auf allen deinen Android-Geräten.</li></ol></details>
        <details class="small" style="margin-top:6px" ${isApple() ? 'open' : ''}><summary style="cursor:pointer">So geht’s auf dem iPhone</summary>
          <ol class="steps small" style="margin-top:8px"><li>„Im Kalender abonnieren“ antippen und bestätigen.</li><li>Alternativ: Einstellungen → Kalender → Accounts → Account hinzufügen → Andere → „Kalenderabo hinzufügen“ und Link einfügen.</li></ol></details>
        <p class="tiny muted" style="margin-top:10px">Der Link ist privat: Wer ihn kennt, sieht deine Trainingstermine. Du kannst ihn jederzeit ungültig machen.</p>
        <button class="btn ghost block" data-revoke style="color:var(--danger)">${ic('trash')} Link widerrufen</button>`
      : html`<button class="btn primary block lg" data-create>${ic('calendar')} Kalender-Link erstellen</button>
        <button class="btn block" data-file style="margin-top:8px">${ic('download')} Einmalig als Datei herunterladen</button>
        <p class="tiny muted" style="margin-top:8px">Die Datei übernimmt den aktuellen Plan einmalig. Das Abo aktualisiert sich dagegen automatisch.</p>`}`);
  };
  draw();

  on(root, 'change', '[name=checkin]', (e, c) => { root.querySelector('#ckRow').style.display = c.checked ? '' : 'none'; });
  on(root, 'submit', '#remForm', async (e, f) => {
    e.preventDefault();
    const fd = new FormData(f);
    try {
      const r = await api.put('/reminders', { trainingTime: fd.get('trainingTime'), alarmMinutes: Number(fd.get('alarmMinutes')), checkin: fd.get('checkin') === 'on', checkinDow: Number(fd.get('checkinDow')), checkinTime: fd.get('checkinTime') });
      data = r; draw();
      toast(r.calendarUrl ? 'Gespeichert – dein Kalender aktualisiert sich automatisch' : 'Gespeichert');
    } catch (err) { toast(err.message, 'err'); }
  });
  on(root, 'click', '[data-create]', async () => {
    try { const r = await api.post('/calendar/token'); data.calendarUrl = r.calendarUrl; draw(); } catch (err) { toast(err.message, 'err'); }
  });
  on(root, 'click', '[data-copy]', async () => {
    try { await navigator.clipboard.writeText(data.calendarUrl); toast('Link kopiert'); } catch { toast('Kopieren nicht möglich', 'err'); }
  });
  on(root, 'click', '[data-file]', async () => {
    try {
      const r = await fetch(API_BASE + '/api/calendar.ics', { headers: { Authorization: `Bearer ${auth.token}` } });
      if (!r.ok) throw new Error('Download fehlgeschlagen');
      const a = document.createElement('a');
      a.href = URL.createObjectURL(await r.blob());
      a.download = 'fitness-coach-training.ics';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    } catch (err) { toast(err.message, 'err'); }
  });
  on(root, 'click', '[data-revoke]', async () => {
    if (!(await confirmDialog('Link widerrufen?', 'Abonnierte Kalender erhalten danach keine Updates mehr. Du kannst jederzeit einen neuen Link erstellen.', 'Widerrufen', true))) return;
    await api.del('/calendar/token');
    data.calendarUrl = null; draw(); toast('Link widerrufen');
  });
}
