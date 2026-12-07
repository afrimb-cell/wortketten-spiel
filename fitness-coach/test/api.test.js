// Integrationstest der REST-API (In-Memory-Datenbank, kein Netzwerkzugriff nach aussen)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.js';
import { createApp } from '../server/index.js';

process.env.OFF_DISABLED = '1';
process.env.COACH_AI = 'off';
let server, base, token;

const call = async (path, { method = 'GET', body } = {}) => {
  const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
  return { status: r.status, data: await r.json().catch(() => null) };
};

before(async () => {
  const app = createApp(openDb(':memory:'));
  await new Promise((res) => { server = app.listen(0, res); });
  base = `http://127.0.0.1:${server.address().port}/api`;
});
after(() => server.close());

test('Registrierung, Login-Schutz und Profil', async () => {
  assert.equal((await call('/dashboard')).status, 401);
  const reg = await call('/auth/register', { method: 'POST', body: { name: 'Test', email: 'test@example.com', password: 'passwort123' } });
  assert.equal(reg.status, 201);
  token = reg.data.token;
  const dup = await call('/auth/register', { method: 'POST', body: { name: 'X', email: 'test@example.com', password: 'passwort123' } });
  assert.equal(dup.status, 409);
  const bad = await call('/profile', { method: 'PUT', body: { age: 30 } });
  assert.equal(bad.status, 400);
  const prof = await call('/profile', { method: 'PUT', body: {
    age: 35, sex: 'm', height: 180, weight: 85, target_weight: 78, goal: 'abnehmen', level: 1, job_activity: 'sitzend',
    days_per_week: 3, session_minutes: 45, location: 'home', equipment: ['dumbbell', 'mat'], injuries: ['knie'], diet: 'normal', allergies: ['laktose'],
  } });
  assert.equal(prof.status, 200, JSON.stringify(prof.data));
  assert.ok(prof.data.targets.kcal > 1500 && prof.data.targets.kcal < 2600);
});

test('Dashboard, Plan, Ernährung, Tagebuch', async () => {
  const d = await call('/dashboard');
  assert.equal(d.status, 200);
  assert.equal(d.data.week.length, 7);
  const plan = await call('/plan');
  assert.equal(plan.data.plan.week.filter((x) => x.type !== 'rest').length, 3);
  const mp = await call('/mealplan');
  assert.equal(mp.data.plan.days.length, 7);
  const search = await call('/foods/search?q=haferflocken');
  assert.ok(search.data.length > 0);
  const add = await call('/diary', { method: 'POST', body: { ref: search.data[0].ref, grams: 80, meal: 'fruehstueck' } });
  assert.equal(add.status, 201);
  const diary = await call('/diary');
  assert.ok(diary.data.totals.kcal > 250);
  // Offline-Synchronisation: gleiche client_id → nur einmal gespeichert (Tagebuch, Wasser)
  const q = { ref: search.data[0].ref, grams: 50, meal: 'snack', client_id: 'diary-client-01', _display: { name: 'x' } };
  const d1 = await call('/diary', { method: 'POST', body: q });
  const d2 = await call('/diary', { method: 'POST', body: q });
  assert.equal(d2.data.duplicate, true);
  assert.equal(d2.data.id, d1.data.id);
  await call(`/diary/${d1.data.id}`, { method: 'DELETE' });
  const w1 = await call('/water', { method: 'POST', body: { ml: 250, client_id: 'water-client-01' } });
  const w2 = await call('/water', { method: 'POST', body: { ml: 250, client_id: 'water-client-01' } });
  assert.equal(w1.data.water, 250);
  assert.equal(w2.data.water, 250);
  const recent = await call('/foods/recent');
  assert.equal(recent.data[0].lastGrams, 80);
  assert.ok(Math.abs(recent.data[0].kcal - search.data[0].kcal) <= 1);
  const list = await call('/shopping-list');
  assert.ok(list.data.length > 0);
});

test('Training speichern und Progression', async () => {
  const plan = (await call('/plan')).data.plan;
  const day = plan.week.find((x) => x.type === 'training');
  const prep = await call(`/workout/prepare?dow=${day.dow}`);
  assert.equal(prep.status, 200);
  const ex = prep.data.day.exercises.find((e) => e.repsMax);
  const sets = Array.from({ length: ex.sets }, () => ({ weight: ex.suggestion.weight ?? null, reps: ex.repsMax, completed: true }));
  const w = await call('/workouts', { method: 'POST', body: { day_key: day.key, title: day.title, duration_min: 40, exercises: [{ exerciseId: ex.exerciseId, sets }] } });
  assert.equal(w.status, 201, JSON.stringify(w.data));
  // Erneutes Senden mit gleicher client_id (Offline-Synchronisation) erzeugt kein Duplikat
  const body = { client_id: 'test-client-0001', day_key: day.key, title: day.title, duration_min: 30, exercises: [{ exerciseId: ex.exerciseId, sets }] };
  const a = await call('/workouts', { method: 'POST', body, date: '2026-01-01' });
  const b = await call('/workouts', { method: 'POST', body });
  assert.equal(a.status, 201);
  assert.equal(b.status, 200);
  assert.equal(b.data.duplicate, true);
  assert.equal(b.data.id, a.data.id);
  await call(`/workouts/${a.data.id}`, { method: 'DELETE' });
  const det = await call(`/exercises/${ex.exerciseId}`);
  assert.equal(det.data.history.length, 1);
  assert.match(det.data.recommendation.message || '', /.+/);
  assert.ok(det.data.history[0].best === null || det.data.history[0].best > 0);
});

test('Eigenes Übungsvideo', async () => {
  const bad = await call('/exercises/kniebeuge_lh/video', { method: 'PUT', body: { url: 'https://evil.example/x' } });
  assert.equal(bad.status, 400);
  const ok = await call('/exercises/kniebeuge_lh/video', { method: 'PUT', body: { url: 'https://youtu.be/abcDEF12345' } });
  assert.equal(ok.data.video, 'https://www.youtube.com/watch?v=abcDEF12345');
  const det = await call('/exercises/kniebeuge_lh');
  assert.equal(det.data.videoSource, 'user');
  const list = await call('/exercises');
  assert.equal(list.data.find((e) => e.id === 'kniebeuge_lh').hasVideo, true);
  const del = await call('/exercises/kniebeuge_lh/video', { method: 'PUT', body: { url: '' } });
  assert.equal(del.data.video, null);
  assert.equal((await call('/exercises/gibtsnicht/video', { method: 'PUT', body: { url: 'https://youtu.be/abcDEF12345' } })).status, 404);
});

test('Erinnerungen und Kalender-Abo', async () => {
  const r0 = await call('/reminders');
  assert.equal(r0.data.calendarUrl, null);
  const r1 = await call('/reminders', { method: 'PUT', body: { trainingTime: '07:30', alarmMinutes: 15, checkinDow: 0, checkinTime: '25:00' } });
  assert.equal(r1.data.settings.trainingTime, '07:30');
  assert.equal(r1.data.settings.checkinTime, '08:00'); // ungültig → Standard
  const tok = await call('/calendar/token', { method: 'POST' });
  const url = tok.data.calendarUrl;
  assert.match(url, /\/api\/calendar\/[\w-]+\.ics$/);
  const res = await fetch(url.replace(/^https?:\/\/[^/]+/, base.replace(/\/api$/, '')));
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/calendar/);
  const ics = await res.text();
  assert.equal((ics.match(/BEGIN:VEVENT/g) || []).length, 4); // 3 Trainings + Check-in
  assert.match(ics, /DTSTART:\d{8}T073000/);
  assert.match(ics, /TRIGGER:-PT15M/);
  assert.match(ics, /RRULE:FREQ=WEEKLY;BYDAY=/);
  assert.ok(ics.split('\r\n').every((l) => Buffer.byteLength(l) <= 75), 'Zeilen gefaltet');
  // Widerrufen
  await call('/calendar/token', { method: 'DELETE' });
  assert.equal((await fetch(url.replace(/^https?:\/\/[^/]+/, base.replace(/\/api$/, '')))).status, 404);
});

test('Wochenrückblick', async () => {
  const r = await call('/review');
  assert.equal(r.status, 200);
  assert.equal(r.data.training.done, 1);
  assert.ok(r.data.score >= 0 && r.data.score <= 100);
  assert.ok(r.data.next.length >= 1 && r.data.next.length <= 3);
  assert.equal(r.data.nutrition.today.n, 1); // heutiger Tag wird separat geführt
  const c = await call('/coach/messages', { method: 'POST', body: { message: 'Wie lief meine Woche?' } });
  assert.match(c.data.content, /Wochen-Score/);
});

test('Check-in, Coach, Export und Konto löschen', async () => {
  assert.equal((await call('/checkins', { method: 'POST', body: { weight: 83.2, waist: 92 } })).status, 201);
  const prog = await call('/progress');
  assert.equal(prog.data.checkins.length, 2);
  const c = await call('/coach/messages', { method: 'POST', body: { message: 'Wie viel Eiweiss brauche ich?' } });
  assert.equal(c.data.source, 'rules');
  assert.match(c.data.content, /Eiweiss/);
  const exp = await call('/export');
  assert.ok(exp.data.profile);
  assert.equal((await call('/account', { method: 'DELETE', body: { password: 'falsch' } })).status, 400);
  assert.equal((await call('/account', { method: 'DELETE', body: { password: 'passwort123' } })).status, 200);
  assert.equal((await call('/me')).status, 401);
});
