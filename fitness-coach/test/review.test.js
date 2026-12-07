// Wochenrückblick: abgeschlossene Woche mit Training, Ernährung, Gewicht und Bestleistung
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.js';
import { createServices } from '../server/services.js';
import { weeklyReview, weekMonday } from '../server/engine/review.js';

test('Rückblick einer abgeschlossenen Woche', () => {
  const db = openDb(':memory:');
  const svc = createServices(db);
  const uid = Number(db.prepare("INSERT INTO users (email, name, password_hash) VALUES ('a@b.ch', 'A', 'x')").run().lastInsertRowid);
  svc.saveProfile(uid, { age: 30, sex: 'm', height: 180, weight: 80, goal: 'abnehmen', level: 2, job_activity: 'sitzend', days_per_week: 3, session_minutes: 60, location: 'gym', diet: 'normal', equipment: [], injuries: [], allergies: [], dislikes: [] });
  svc.regeneratePlan(uid, 'test');
  const t = svc.targets(uid);
  const mon = '2026-11-23', prevMon = '2026-11-16';
  const day = (i, base = mon) => { const d = new Date(base + 'T12:00:00'); d.setDate(d.getDate() + i); return d.toISOString().slice(0, 10); };
  const workout = (date, vol, w) => {
    const id = Number(db.prepare('INSERT INTO workouts (user_id, date, title, finished_at, duration_min, volume, rating) VALUES (?, ?, ?, ?, 50, ?, 4)').run(uid, date, 'Test', date + 'T18:00:00', vol).lastInsertRowid);
    for (let s = 1; s <= 3; s++) db.prepare('INSERT INTO set_logs (workout_id, user_id, exercise_id, set_no, weight, reps, date) VALUES (?, ?, ?, ?, ?, 8, ?)').run(id, uid, 'bankdruecken', s, w, date);
  };
  workout(day(0, prevMon), 3000, 60);
  workout(day(0), 3300, 62.5); workout(day(2), 3400, 62.5); workout(day(4), 3500, 65);
  for (let i = 0; i < 7; i++) db.prepare("INSERT INTO food_entries (user_id, date, meal, name, grams, kcal, protein, carbs, fat) VALUES (?, ?, 'mittag', 'x', 100, ?, ?, 0, 0)").run(uid, day(i), t.kcal, t.protein);
  db.prepare("INSERT INTO checkins (user_id, date, weight, source) VALUES (?, ?, 80, 'manual')").run(uid, day(0, prevMon));
  db.prepare("INSERT INTO checkins (user_id, date, weight, source) VALUES (?, ?, 79.4, 'manual')").run(uid, day(6));

  const r = weeklyReview(svc, db, uid, mon, '2026-12-01');
  assert.equal(r.complete, true);
  assert.equal(r.training.done, 3);
  assert.equal(r.nutrition.loggedDays, 7);
  assert.equal(r.nutrition.kcalHit, 7);
  assert.equal(r.body.weightChange, -0.6);
  assert.equal(r.prs.length, 1);
  assert.equal(r.prs[0].exerciseId, 'bankdruecken');
  assert.equal(r.score, 100);
  assert.ok(r.good.some((g) => /Bestleistung/.test(g)));
  assert.equal(r.improve.length, 0);
  assert.equal(weekMonday(new Date('2026-11-29T12:00:00')), mon);
});
