// Wöchentlicher E-Mail-Bericht: Einstellungen, Abmelde-Link und Zeitplan (Montag ab REPORT_HOUR Uhr, Serverzeit)
import crypto from 'node:crypto';
import { parse } from './db.js';
import { weeklyReview, weekMonday } from './engine/review.js';
import { renderWeeklyEmail } from './engine/reportMail.js';
import { isoDate } from './engine/training.js';

const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoDate(d); };

export function createReports(db, svc, mailer, { appUrl = process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || '', sendHour = Number(process.env.REPORT_HOUR ?? 7) } = {}) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS report_tokens (
      user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
      token TEXT NOT NULL UNIQUE
    );
    CREATE TABLE IF NOT EXISTS email_reports (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      week TEXT NOT NULL,
      sent_at TEXT NOT NULL DEFAULT (datetime('now')),
      PRIMARY KEY (user_id, week)
    );`);

  const settings = (userId) => parse(db.prepare('SELECT data FROM user_settings WHERE user_id = ?').get(userId)?.data, {});
  const saveSettings = (userId, data) => db.prepare('INSERT INTO user_settings (user_id, data) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data').run(userId, JSON.stringify(data));

  function token(userId) {
    const row = db.prepare('SELECT token FROM report_tokens WHERE user_id = ?').get(userId);
    if (row) return row.token;
    const t = crypto.randomBytes(24).toString('base64url');
    db.prepare('INSERT INTO report_tokens (user_id, token) VALUES (?, ?)').run(userId, t);
    return t;
  }

  const status = (userId) => {
    const last = db.prepare('SELECT week, sent_at FROM email_reports WHERE user_id = ? ORDER BY week DESC LIMIT 1').get(userId);
    return { enabled: !!settings(userId).weeklyEmail?.enabled, available: mailer.available(), lastSent: last || null, sendHour };
  };

  function setEnabled(userId, enabled) {
    const s = settings(userId);
    saveSettings(userId, { ...s, weeklyEmail: { ...(s.weeklyEmail || {}), enabled: !!enabled } });
    return status(userId);
  }

  function unsubscribe(tok) {
    const row = db.prepare('SELECT user_id FROM report_tokens WHERE token = ?').get(tok);
    if (!row) return false;
    setEnabled(row.user_id, false);
    return true;
  }

  // Bericht für eine abgeschlossene Woche erstellen
  function build(userId, monday, { base = appUrl, today } = {}) {
    const user = db.prepare('SELECT id, email, name FROM users WHERE id = ?').get(userId);
    const rv = weeklyReview(svc, db, userId, monday, today || svc.today());
    const unsubscribeUrl = base ? `${base}/api/report/unsubscribe/${token(userId)}` : '';
    return { user, review: rv, ...renderWeeklyEmail(rv, { name: user.name, appUrl: base, unsubscribeUrl }), unsubscribeUrl };
  }

  async function sendFor(userId, monday, opts = {}) {
    const m = build(userId, monday, opts);
    await mailer.send({
      to: m.user.email, subject: m.subject, html: m.html, text: m.text,
      headers: m.unsubscribeUrl ? { 'List-Unsubscribe': `<${m.unsubscribeUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } : undefined,
    });
    return m;
  }

  // Fällige Berichte verschicken: ab Montag sendHour Uhr für die Vorwoche, einmal pro Woche und Nutzer
  let running = false;
  async function runDue(now = new Date()) {
    if (running || !mailer.available() || !appUrl) return { sent: 0 };
    running = true;
    let sent = 0;
    try {
      const thisMonday = weekMonday(now);
      if (isoDate(now) === thisMonday && now.getHours() < sendHour) return { sent };
      const lastMonday = addDays(thisMonday, -7);
      const rows = db.prepare(`SELECT s.user_id, s.data FROM user_settings s JOIN profiles p ON p.user_id = s.user_id
        JOIN users u ON u.id = s.user_id WHERE date(u.created_at) < ?`).all(thisMonday);
      for (const row of rows) {
        if (!parse(row.data, {}).weeklyEmail?.enabled) continue;
        if (db.prepare('SELECT 1 FROM email_reports WHERE user_id = ? AND week = ?').get(row.user_id, lastMonday)) continue;
        try {
          await sendFor(row.user_id, lastMonday, { today: isoDate(now) });
          db.prepare('INSERT OR IGNORE INTO email_reports (user_id, week) VALUES (?, ?)').run(row.user_id, lastMonday);
          sent++;
        } catch (e) {
          console.error(`[wochenbericht] Versand an Nutzer ${row.user_id} fehlgeschlagen:`, e.message);
        }
      }
    } finally { running = false; }
    return { sent };
  }

  function start(intervalMs = 15 * 60 * 1000) {
    if (!mailer.available()) return null;
    if (!appUrl) { console.warn('[wochenbericht] APP_URL fehlt – automatischer Versand ist deaktiviert.'); return null; }
    const tick = () => runDue().catch((e) => console.error('[wochenbericht]', e.message));
    setTimeout(tick, 5000).unref();
    const h = setInterval(tick, intervalMs); h.unref();
    return h;
  }

  return { status, setEnabled, unsubscribe, build, sendFor, runDue, start, lastWeek: (now = new Date()) => addDays(weekMonday(now), -7) };
}
