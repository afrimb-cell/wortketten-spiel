// Wochenbericht per E-Mail: aktivieren, Vorschau, Testmail
import { api } from '../api.js';
import { html, sheet, toast, ic, on, fmt } from '../ui.js';

export async function reportSheet() {
  let data;
  try { data = await api.get('/report/email'); } catch (e) { return toast(e.message, 'err'); }
  const s = sheet('Wochenbericht per E-Mail', '<div id="rep"></div>');
  const root = s.el.querySelector('#rep');

  const draw = () => {
    root.innerHTML = String(html`
      <p class="small muted">Jeden Montag ab ${data.sendHour} Uhr bekommst du deinen Wochenrückblick per E-Mail: Score, Trainings, Kalorien, Eiweiss, Gewicht, neue Bestleistungen und drei konkrete Vorhaben für die neue Woche.</p>
      <label class="list-item" style="cursor:pointer;gap:12px">
        <input type="checkbox" data-toggle ${data.enabled ? 'checked' : ''} style="width:22px;height:22px;min-height:22px">
        <div class="grow"><b>Wochenbericht senden</b><div class="tiny muted">an ${data.email}</div></div>
      </label>
      ${!data.available ? html`<p class="tiny" style="color:var(--warn);margin-top:8px">${ic('info')} Auf diesem Server ist noch kein E-Mail-Versand eingerichtet. Deine Einstellung wird gespeichert, verschickt wird erst, wenn der Betreiber SMTP konfiguriert hat.</p>` : ''}
      ${data.lastSent ? html`<p class="tiny muted" style="margin-top:8px">Zuletzt verschickt: Woche ab ${fmt.date(data.lastSent.week)}</p>` : ''}
      <div class="row" style="gap:8px;margin-top:14px">
        <button class="btn block" data-preview>${ic('mail')} Vorschau</button>
        ${data.available ? html`<button class="btn block" data-test>${ic('send')} Testmail</button>` : ''}
      </div>
      <div id="prev" style="margin-top:12px"></div>`);
  };
  draw();

  on(root, 'change', '[data-toggle]', async (e, c) => {
    try {
      data = await api.put('/report/email', { enabled: c.checked });
      draw();
      toast(data.enabled ? 'Wochenbericht aktiviert' : 'Wochenbericht deaktiviert');
    } catch (err) { c.checked = !c.checked; toast(err.message, 'err'); }
  });
  on(root, 'click', '[data-preview]', async () => {
    const box = root.querySelector('#prev');
    box.innerHTML = '<p class="tiny muted">Vorschau wird erstellt …</p>';
    try {
      const p = await api.get('/report/email/preview');
      box.innerHTML = String(html`<div class="tiny muted" style="margin-bottom:6px">Betreff: <b>${p.subject}</b></div>`);
      const f = document.createElement('iframe');
      f.setAttribute('sandbox', '');
      f.title = 'Vorschau Wochenbericht';
      f.style.cssText = 'width:100%;height:560px;border:1px solid var(--line);border-radius:12px;background:#0b0c0d';
      f.srcdoc = p.html;
      box.appendChild(f);
    } catch (err) { box.innerHTML = ''; toast(err.message, 'err'); }
  });
  on(root, 'click', '[data-test]', async (e, b) => {
    b.disabled = true;
    try { const r = await api.post('/report/email/test'); toast(`Testmail an ${r.to} verschickt`); } catch (err) { toast(err.message, 'err'); }
    setTimeout(() => { b.disabled = false; }, 2000);
  });
}
