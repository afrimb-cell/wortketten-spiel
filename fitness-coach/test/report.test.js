// Wochenbericht per E-Mail: Zeitplan, Inhalt, Abmeldung und API
import { test } from 'node:test';
import assert from 'node:assert/strict';
import nodemailer from 'nodemailer';
import { openDb } from '../server/db.js';
import { createServices } from '../server/services.js';
import { createMailer } from '../server/mailer.js';
import { createReports } from '../server/reports.js';
import { createApp } from '../server/index.js';

process.env.OFF_DISABLED = '1';
process.env.COACH_AI = 'off';
const PROFILE = { age: 30, sex: 'w', height: 168, weight: 64, goal: 'abnehmen', level: 1, job_activity: 'sitzend', days_per_week: 3, session_minutes: 45, location: 'home', diet: 'normal', equipment: [], injuries: [], allergies: [], dislikes: [] };
const testMailer = () => createMailer({ transport: nodemailer.createTransport({ jsonTransport: true }), from: 'Coach <coach@example.ch>' });

function setup() {
  const db = openDb(':memory:');
  const svc = createServices(db);
  const mailer = testMailer();
  const reports = createReports(db, svc, mailer, { appUrl: 'https://fit.example.ch', sendHour: 7 });
  const user = (email, name) => {
    const id = Number(db.prepare("INSERT INTO users (email, name, password_hash, created_at) VALUES (?, ?, 'x', '2026-11-01 10:00:00')").run(email, name).lastInsertRowid);
    svc.saveProfile(id, PROFILE); svc.regeneratePlan(id, 'test');
    return id;
  };
  return { db, svc, mailer, reports, user };
}

test('Versand montags ab 7 Uhr, einmal pro Woche, nur bei aktivem Bericht', async () => {
  const { db, mailer, reports, user } = setup();
  const anna = user('anna@example.ch', 'Anna');
  const ben = user('ben@example.ch', 'Ben');
  reports.setEnabled(anna, true);
  db.prepare("INSERT INTO workouts (user_id, date, title, finished_at, duration_min, volume) VALUES (?, '2026-11-24', 'Ganzkörper A', '2026-11-24T18:00:00', 45, 2000)").run(anna);

  assert.equal((await reports.runDue(new Date('2026-11-30T06:30:00'))).sent, 0, 'vor 7 Uhr nichts');
  assert.equal((await reports.runDue(new Date('2026-11-30T07:05:00'))).sent, 1);
  assert.equal((await reports.runDue(new Date('2026-12-02T10:00:00'))).sent, 0, 'pro Woche nur einmal');
  assert.equal(mailer.sent.length, 1);
  const m = mailer.sent[0];
  assert.equal(m.to, 'anna@example.ch');
  assert.match(m.subject, /Wochenrückblick 23\.11\.–29\.11\.2026: \d+\/100/);
  assert.match(m.html, /Hallo Anna/);
  assert.match(m.html, /https:\/\/fit\.example\.ch\/#\/progress\/week\/2026-11-23/);
  assert.match(m.text, /Trainings: 1\/3/);
  assert.match(m.headers['List-Unsubscribe'], /^<https:\/\/fit\.example\.ch\/api\/report\/unsubscribe\/[\w-]+>$/);
  assert.equal(reports.status(anna).lastSent.week, '2026-11-23');
  assert.equal(reports.status(ben).enabled, false);

  // Abmelden über den Link
  const tok = m.headers['List-Unsubscribe'].match(/unsubscribe\/([\w-]+)>/)[1];
  assert.equal(reports.unsubscribe(tok), true);
  assert.equal(reports.status(anna).enabled, false);
  assert.equal(reports.unsubscribe('falsch-falsch-falsch-falsch'), false);
  assert.equal((await reports.runDue(new Date('2026-12-07T08:00:00'))).sent, 0);
});

test('Namen und Texte werden im HTML maskiert', () => {
  const { reports, user } = setup();
  const id = user('x@example.ch', '<script>alert(1)</script>');
  const m = reports.build(id, '2026-11-23', { today: '2026-12-01' });
  assert.ok(!m.html.includes('<script>alert'));
  assert.match(m.html, /&lt;script&gt;/);
});

test('API: Einstellung, Vorschau, Testmail, Abmeldeseite', async () => {
  const mailer = testMailer();
  const app = createApp(openDb(':memory:'), { mailer, appUrl: 'https://fit.example.ch' });
  const server = await new Promise((res) => { const s = app.listen(0, () => res(s)); });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  let token;
  const call = async (path, { method = 'GET', body } = {}) => {
    const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, data: await r.json().catch(() => null) };
  };
  try {
    token = (await call('/auth/register', { method: 'POST', body: { name: 'Lea', email: 'lea@example.ch', password: 'passwort123' } })).data.token;
    await call('/profile', { method: 'PUT', body: PROFILE });
    let s = await call('/report/email');
    assert.deepEqual([s.data.enabled, s.data.available, s.data.email], [false, true, 'lea@example.ch']);
    s = await call('/report/email', { method: 'PUT', body: { enabled: true } });
    assert.equal(s.data.enabled, true);
    const pv = await call('/report/email/preview');
    assert.match(pv.data.subject, /Wochenrückblick/);
    assert.match(pv.data.html, /Wochenbericht abbestellen/);
    const t1 = await call('/report/email/test', { method: 'POST' });
    assert.equal(t1.status, 200);
    assert.equal(mailer.sent.at(-1).to, 'lea@example.ch');
    assert.equal((await call('/report/email/test', { method: 'POST' })).status, 429);

    const link = pv.data.html.match(/https:\/\/fit\.example\.ch(\/api\/report\/unsubscribe\/[\w-]+)/)[1];
    const page = await fetch(base.replace('/api', '') + link);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /Abbestellen/);
    assert.equal((await call('/report/email')).data.enabled, true, 'GET meldet nicht ab');
    const post = await fetch(base.replace('/api', '') + link, { method: 'POST' });
    assert.equal(post.status, 200);
    assert.equal((await call('/report/email')).data.enabled, false);
    assert.equal((await fetch(base + '/report/unsubscribe/ungueltig-ungueltig-123')).status, 404);
  } finally { server.close(); }
});
