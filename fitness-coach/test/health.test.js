// Apple Health / Health Connect: Import ohne Duplikate, Dashboard, Rückblick, CORS für die native App
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../server/db.js';
import { createApp } from '../server/index.js';
import { isoDate } from '../server/engine/training.js';

process.env.OFF_DISABLED = '1';
process.env.COACH_AI = 'off';

test('Health-Import, Dashboard, Rückblick und CORS', async () => {
  const app = createApp(openDb(':memory:'));
  const server = await new Promise((res) => { const s = app.listen(0, () => res(s)); });
  const root = `http://127.0.0.1:${server.address().port}`;
  let token;
  const call = async (path, { method = 'GET', body } = {}) => {
    const r = await fetch(root + '/api' + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, data: await r.json().catch(() => null) };
  };
  try {
    token = (await call('/auth/register', { method: 'POST', body: { name: 'H', email: 'h@example.ch', password: 'passwort123' } })).data.token;
    await call('/profile', { method: 'PUT', body: { age: 40, sex: 'm', height: 178, weight: 82, goal: 'abnehmen', level: 1, job_activity: 'sitzend', days_per_week: 3, session_minutes: 45, location: 'home' } });
    const today = isoDate(new Date());
    const start = new Date(); start.setHours(7, 0, 0, 0);
    const payload = {
      source: 'apple_health',
      samples: [{ date: today, weight: 81.6 }, { date: today, body_fat: 22.5 }, { date: '2026-13-01', weight: 80 }],
      daily: [{ date: today, steps: 9234, active_kcal: 512, sleep_hours: 7.4, resting_hr: 58 }],
      workouts: [{ id: 'HK-1', type: 'running', date: today, start: start.toISOString(), duration_min: 32, kcal: 340, distance_km: 5.2, source_name: 'Apple Watch' }],
    };
    const first = await call('/integrations/health', { method: 'POST', body: payload });
    assert.deepEqual([first.data.checkins, first.data.days, first.data.activities], [2, 1, 1]);
    const again = await call('/integrations/health', { method: 'POST', body: { ...payload, daily: [{ date: today, steps: 10100 }] } });
    assert.equal(again.data.activities, 0, 'Workout nicht doppelt');

    const prog = await call('/progress');
    const hk = prog.data.checkins.filter((c) => c.source === 'apple_health');
    assert.equal(hk.length, 1, 'ein Check-in pro Tag und Quelle');
    assert.deepEqual([hk[0].weight, hk[0].body_fat], [81.6, 22.5]);

    const dash = await call('/dashboard');
    assert.equal(dash.data.health.today.steps, 10100);
    assert.equal(dash.data.health.today.sleep_hours, 7.4, 'Werte bleiben beim Teil-Update erhalten');
    assert.equal(dash.data.health.activities[0].name, 'Laufen');

    const h = await call('/health');
    assert.equal(h.data.connected, true);
    assert.equal(h.data.activities.length, 1);

    const rv = await call('/review');
    assert.equal(rv.data.activity.extra, 1);
    assert.ok(rv.data.good.some((g) => /weitere Aktivität/.test(g)));

    // CORS-Preflight der nativen App
    const pre = await fetch(root + '/api/dashboard', { method: 'OPTIONS', headers: { Origin: 'capacitor://localhost', 'Access-Control-Request-Method': 'GET', 'Access-Control-Request-Headers': 'authorization' } });
    assert.equal(pre.status, 204);
    assert.equal(pre.headers.get('access-control-allow-origin'), 'capacitor://localhost');
    const foreign = await fetch(root + '/api/meta', { headers: { Origin: 'https://evil.example' } });
    assert.equal(foreign.headers.get('access-control-allow-origin'), null);
  } finally { server.close(); }
});
