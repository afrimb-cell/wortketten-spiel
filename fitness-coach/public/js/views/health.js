// Apple Health / Health Connect: verbinden, synchronisieren, Übersicht der importierten Werte
import { API_BASE } from '../config.js';
import { api, auth } from '../api.js';
import { html, sheet, toast, ic, on, fmt } from '../ui.js';
import { isNative, platform, healthName, healthAvailable, healthState, connectHealth, disconnectHealth, syncHealth, openHealthSettings } from '../native.js';

const n0 = (v) => (v == null ? '–' : Number(v).toLocaleString('de-CH'));
const ago = (t) => {
  if (!t) return 'noch nie';
  const m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? 'gerade eben' : m < 60 ? `vor ${m} Min.` : m < 1440 ? `vor ${Math.round(m / 60)} Std.` : fmt.date(new Date(t).toISOString().slice(0, 10));
};

export async function healthSheet() {
  const native = isNative();
  const name = native ? healthName() : 'Apple Health / Health Connect';
  const s = sheet(native ? healthName() : 'Apple Health, Watch & Health Connect', '<div id="hl"><p class="small muted">Lädt …</p></div>');
  const root = s.el.querySelector('#hl');
  let avail = native ? await healthAvailable() : { available: false };
  let data = { connected: false, daily: [], activities: [] };

  const load = async () => { try { data = await api.get('/health'); } catch { /* offline */ } };
  await load();

  const overview = () => {
    const last7 = data.daily.slice(-7).reverse();
    return html`
      ${last7.length ? html`<h3 style="margin-top:18px">Letzte Tage</h3>
        <div class="card flat" style="padding:0;overflow-x:auto"><table class="tbl small" style="width:100%;border-collapse:collapse">
          <thead><tr><th style="text-align:left;padding:8px">Tag</th><th style="text-align:right;padding:8px">Schritte</th><th style="text-align:right;padding:8px">Aktiv</th><th style="text-align:right;padding:8px">Schlaf</th><th style="text-align:right;padding:8px">Ruhepuls</th></tr></thead>
          <tbody>${last7.map((d) => html`<tr style="border-top:1px solid var(--line)"><td style="padding:8px">${fmt.short(d.date)}</td><td style="text-align:right;padding:8px">${n0(d.steps)}</td><td style="text-align:right;padding:8px">${d.active_kcal != null ? `${n0(d.active_kcal)} kcal` : '–'}</td><td style="text-align:right;padding:8px">${d.sleep_hours != null ? `${String(d.sleep_hours).replace('.', ',')} h` : '–'}</td><td style="text-align:right;padding:8px">${d.resting_hr ?? '–'}</td></tr>`)}</tbody></table></div>` : ''}
      ${data.activities.length ? html`<h3 style="margin-top:18px">Aktivitäten (30 Tage)</h3>
        <div class="list">${data.activities.slice(0, 8).map((a) => html`<div class="list-item"><div class="grow"><b>${a.name}</b><div class="tiny muted">${fmt.short(a.date)} · ${a.duration_min} Min.${a.kcal ? ` · ${a.kcal} kcal` : ''}${a.distance_km ? ` · ${String(a.distance_km).replace('.', ',')} km` : ''}${a.source_name ? ` · ${a.source_name}` : ''}</div></div></div>`)}</div>` : ''}`;
  };

  const drawNative = () => {
    const st = healthState.get();
    const r = st.lastResult;
    root.innerHTML = String(html`
      <p class="small muted">Verbinde die App mit ${name}. Dann fliessen Gewicht und Körperfett (z. B. von deiner smarten Waage), Schritte, aktive Kalorien, Schlaf, Ruhepuls und Workouts${platform() === 'ios' ? ' deiner Apple Watch' : ' deiner Uhr'} automatisch in deinen Fortschritt, den Wochenrückblick und den Coach ein. Gewicht aus dem Check-in und getrunkenes Wasser schreibt die App zurück nach ${name}.</p>
      ${!avail.available ? html`<p class="small" style="color:var(--warn)">${ic('info')} ${name} ist auf diesem Gerät nicht verfügbar${platform() === 'android' ? ' – bitte „Health Connect“ aus dem Play Store installieren' : ''}.</p>` : ''}
      ${st.enabled ? html`
        <div class="list-item"><div class="grow"><b>${ic('check')} Verbunden</b><div class="tiny muted">Zuletzt synchronisiert: ${ago(st.lastSync)}${r ? ` · ${r.checkins} Messwerte, ${r.days} Tage, ${r.activities} neue Aktivitäten` : ''}</div></div></div>
        <button class="btn primary block" data-sync style="margin-top:10px">${ic('refresh')} Jetzt synchronisieren</button>
        <div class="row" style="gap:8px;margin-top:8px">
          ${platform() === 'android' ? html`<button class="btn block" data-settings>Berechtigungen</button>` : ''}
          <button class="btn block ghost" data-off>Trennen</button>
        </div>
        ${platform() === 'ios' ? html`<p class="tiny muted" style="margin-top:8px">Berechtigungen änderst du in der Health-App unter Profil → Apps → Fitness Coach.</p>` : ''}`
      : html`<button class="btn primary block lg" data-connect ${avail.available ? '' : 'disabled'}>${ic('sparkle')} Mit ${name} verbinden</button>`}
      ${overview()}`);
  };

  const drawWeb = () => {
    root.innerHTML = String(html`
      <p class="small">In der <b>iPhone- und Android-App</b> verbindest du dich direkt mit Apple Health bzw. Health Connect: Gewicht, Körperfett, Schritte, Schlaf, Ruhepuls und Workouts deiner Apple Watch werden automatisch übernommen.</p>
      ${data.connected ? html`<p class="small" style="color:var(--accent)">${ic('check')} Von deinem Handy kommen bereits Gesundheitsdaten an.</p>` : ''}
      ${overview()}
      <details class="small" style="margin-top:16px"><summary style="cursor:pointer"><b>Ohne App: iOS-Kurzbefehle oder eigene Skripte</b></summary>
        <p class="small" style="margin-top:8px">Automation „Täglich“ → „Health-Messwerte abrufen“ → „Inhalte von URL abrufen“ (Methode POST, JSON):</p>
        <div class="card flat small" style="margin:8px 0;word-break:break-all"><b>POST</b> <code>${API_BASE || location.origin}/api/integrations/health</code><br>
          Header: <code>Authorization: Bearer &lt;dein Token&gt;</code><br>
          Body: <code>{"source":"apple_health","samples":[{"date":"2026-01-15","weight":78.4,"body_fat":18.2}],"daily":[{"date":"2026-01-15","steps":9400,"sleep_hours":7.2}]}</code></div>
        <button class="btn block" data-token>${ic('download')} Token in Zwischenablage kopieren</button>
        <p class="tiny muted" style="margin-top:8px">Behandle den Token wie ein Passwort. Er wird ungültig, wenn du dich abmeldest oder das Passwort änderst.</p>
      </details>`);
  };

  const draw = () => (native ? drawNative() : drawWeb());
  draw();

  const busy = async (btn, fn) => { btn.disabled = true; try { await fn(); } catch (e) { toast(e.message || 'Fehlgeschlagen', 'err'); } btn.disabled = false; };
  on(root, 'click', '[data-connect]', (e, b) => busy(b, async () => {
    const { result } = await connectHealth();
    await load(); draw();
    toast(result ? `Verbunden – ${result.checkins} Messwerte und ${result.activities} Aktivitäten übernommen` : 'Verbunden');
  }));
  on(root, 'click', '[data-sync]', (e, b) => busy(b, async () => {
    const r = await syncHealth({ days: 14, force: true });
    await load(); draw();
    toast(r ? `Synchronisiert – ${r.activities} neue Aktivitäten` : 'Synchronisiert');
  }));
  on(root, 'click', '[data-off]', () => { disconnectHealth(); draw(); toast('Getrennt – bereits übertragene Daten bleiben erhalten'); });
  on(root, 'click', '[data-settings]', () => openHealthSettings());
  on(root, 'click', '[data-token]', async () => {
    try { await navigator.clipboard.writeText(auth.token); toast('Token kopiert'); } catch { toast('Kopieren nicht möglich', 'err'); }
  });
}
