// Wochenbericht als E-Mail (HTML mit Inline-Styles für Mail-Programme + Textversion)
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const C = { bg: '#0b0c0d', card: '#17191c', line: '#2a2e33', text: '#f1f3f4', text2: '#a3a9b0', accent: '#22c55e', warn: '#f59e0b' };
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

const fmtDate = (iso) => { const [y, m, d] = iso.split('-'); return `${Number(d)}.${Number(m)}.${y}`; };
const fmtShort = (iso) => { const [, m, d] = iso.split('-'); return `${Number(d)}.${Number(m)}.`; };
const num = (v) => Number(v).toLocaleString('de-CH');

export function reportKpis(rv) {
  const t = rv.training, n = rv.nutrition, b = rv.body;
  return [
    ['Trainings', `${t.done}/${t.planned}`, t.minutes ? `${t.minutes} Min.` : ''],
    ['Ø Kalorien', n.avgKcal != null ? num(n.avgKcal) : '–', n.targetKcal ? `Ziel ${num(n.targetKcal)}` : ''],
    ['Ø Eiweiss', n.avgProtein != null ? `${n.avgProtein} g` : '–', n.targetProtein ? `Ziel ${n.targetProtein} g` : ''],
    ['Gewicht', b.weightNow != null ? `${b.weightNow} kg` : '–', b.weightChange != null ? `${b.weightChange > 0 ? '+' : ''}${b.weightChange} kg` : ''],
  ];
}

/**
 * @param rv   Ergebnis von weeklyReview()
 * @param opts { name, appUrl, unsubscribeUrl }
 */
export function renderWeeklyEmail(rv, { name = '', appUrl = '', unsubscribeUrl = '' } = {}) {
  const range = `${fmtShort(rv.monday)}–${fmtDate(rv.sunday)}`;
  const subject = `Dein Wochenrückblick ${range}: ${rv.score}/100`;
  const link = `${appUrl}/#/progress/week/${rv.monday}`;
  const kpis = reportKpis(rv);
  const scoreColor = rv.score >= 65 ? C.accent : rv.score >= 40 ? C.warn : C.text2;

  const list = (title, items, mark, color) => items.length ? `
    <tr><td style="padding:18px 24px 0">
      <div style="font-size:15px;font-weight:700;color:${C.text};margin:0 0 8px">${esc(title)}</div>
      ${items.map((i) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
        <td width="22" valign="top" style="color:${color};font-size:15px;line-height:22px">${mark}</td>
        <td style="color:${C.text2};font-size:15px;line-height:22px;padding-bottom:6px">${esc(i)}</td></tr></table>`).join('')}
    </td></tr>` : '';

  const prs = rv.prs.length ? `
    <tr><td style="padding:18px 24px 0">
      <div style="font-size:15px;font-weight:700;color:${C.text};margin:0 0 8px">🏆 Neue Bestleistungen</div>
      ${rv.prs.map((p) => `<div style="color:${C.text2};font-size:15px;line-height:22px">${esc(p.name)}: <b style="color:${C.text}">${esc(p.e1rm)} kg</b> geschätztes 1RM <span style="color:${C.accent}">(+${esc(p.gain)} kg)</span></div>`).join('')}
    </td></tr>` : '';

  const html = `<!DOCTYPE html>
<html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark light"><title>${esc(subject)}</title></head>
<body style="margin:0;padding:0;background:${C.bg};font-family:${FONT}">
<div style="display:none;max-height:0;overflow:hidden">${esc(rv.headline)} – ${esc(rv.next[0] || '')}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.bg}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:${C.card};border:1px solid ${C.line};border-radius:16px">
  <tr><td style="padding:24px 24px 0">
    <div style="font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${C.accent}">Fitness Coach · Wochenrückblick</div>
    <div style="font-size:13px;color:${C.text2};margin-top:4px">${esc(range)}</div>
  </td></tr>
  <tr><td style="padding:18px 24px 0">
    <table role="presentation" cellpadding="0" cellspacing="0"><tr>
      <td style="width:84px;height:84px;border-radius:42px;border:4px solid ${scoreColor};text-align:center;vertical-align:middle;color:${C.text};font-size:30px;font-weight:800">${rv.score}</td>
      <td style="padding-left:16px">
        <div style="font-size:21px;font-weight:800;color:${C.text};line-height:1.25">${esc(rv.headline)}</div>
        <div style="font-size:14px;color:${C.text2};margin-top:4px">${name ? `Hallo ${esc(name)}, h` : 'H'}ier ist deine Bilanz der letzten Woche.</div>
      </td></tr></table>
  </td></tr>
  <tr><td style="padding:18px 18px 0">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
    ${kpis.map(([l, v, s]) => `<td width="25%" valign="top" style="padding:0 6px"><div style="background:#1e2125;border-radius:10px;padding:10px 8px;text-align:center">
      <div style="font-size:12px;color:${C.text2}">${esc(l)}</div>
      <div style="font-size:18px;font-weight:800;color:${C.text};margin-top:2px">${esc(v)}</div>
      <div style="font-size:11px;color:${C.text2};margin-top:2px">${esc(s) || '&nbsp;'}</div></div></td>`).join('')}
    </tr></table>
  </td></tr>
  ${list('Das lief gut', rv.good, '✓', C.accent)}
  ${list('Da geht noch mehr', rv.improve, '•', C.warn)}
  ${prs}
  ${list('Deine Vorhaben für diese Woche', rv.next, '→', C.accent)}
  <tr><td align="center" style="padding:24px">
    <a href="${esc(link)}" style="display:inline-block;background:${C.accent};color:#06210f;font-weight:700;font-size:16px;text-decoration:none;padding:13px 26px;border-radius:12px">Wochenrückblick öffnen</a>
  </td></tr>
</table>
<div style="max-width:560px;color:#6f767e;font-size:12px;line-height:18px;padding:14px 12px">
  Du erhältst diese E-Mail, weil du den Wochenbericht in deinem Profil aktiviert hast.
  ${unsubscribeUrl ? `<a href="${esc(unsubscribeUrl)}" style="color:#a3a9b0">Wochenbericht abbestellen</a>` : ''}
</div>
</td></tr></table>
</body></html>`;

  const tl = (title, items, mark) => items.length ? `\n${title}\n${items.map((i) => `${mark} ${i}`).join('\n')}\n` : '';
  const text = [
    `FITNESS COACH · WOCHENRÜCKBLICK ${range}`,
    '',
    `${rv.score}/100 – ${rv.headline}`,
    '',
    kpis.map(([l, v, s]) => `${l}: ${v}${s ? ` (${s})` : ''}`).join('\n'),
    tl('Das lief gut:', rv.good, '✓'),
    tl('Da geht noch mehr:', rv.improve, '•'),
    rv.prs.length ? tl('Neue Bestleistungen:', rv.prs.map((p) => `${p.name}: ${p.e1rm} kg (+${p.gain} kg)`), '🏆') : '',
    tl('Deine Vorhaben für diese Woche:', rv.next, '→'),
    `\nWochenrückblick öffnen: ${link}`,
    unsubscribeUrl ? `Abbestellen: ${unsubscribeUrl}` : '',
  ].filter((x) => x !== '').join('\n');

  return { subject, html, text };
}
