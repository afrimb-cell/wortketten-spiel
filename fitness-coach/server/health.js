// Gesundheitsdaten aus Apple Health / Health Connect (über die native App oder Kurzbefehle)
// - Gewicht & Körperfett → Check-ins (pro Tag und Quelle genau ein Eintrag, wiederholte Syncs überschreiben)
// - Tageswerte (Schritte, aktive kcal, Schlaf, Ruhepuls) → health_daily
// - Workouts von Apple Watch & Co. → health_activities (Duplikate über die Plattform-ID ausgeschlossen)
import { tx } from './db.js';

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const validDate = (d) => { if (typeof d !== 'string' || !DATE_RE.test(d)) return false; const t = new Date(d + 'T12:00:00Z'); return !Number.isNaN(t.getTime()) && t.toISOString().slice(0, 10) === d; };
export const HEALTH_SOURCES = ['apple_health', 'health_connect', 'google_fit', 'watch', 'import'];
const num = (v, min, max) => { const n = Number(v); return v == null || v === '' || !Number.isFinite(n) || n < min || n > max ? null : Math.round(n * 10) / 10; };
const str = (v, n) => String(v ?? '').trim().slice(0, n);

// Deutsche Namen für häufige Workout-Typen (Apple Health / Health Connect)
const ACTIVITY_NAMES = {
  running: 'Laufen', runningTreadmill: 'Laufband', walking: 'Gehen', hiking: 'Wandern', cycling: 'Velo', bikingStationary: 'Indoor-Velo',
  swimming: 'Schwimmen', swimmingPool: 'Schwimmen', swimmingOpenWater: 'Freiwasserschwimmen', yoga: 'Yoga', pilates: 'Pilates',
  functionalStrengthTraining: 'Funktionelles Krafttraining', traditionalStrengthTraining: 'Krafttraining', strengthTraining: 'Krafttraining', weightlifting: 'Gewichtheben',
  highIntensityIntervalTraining: 'HIIT', crossTraining: 'Crosstraining', elliptical: 'Crosstrainer', rowing: 'Rudern', rowingMachine: 'Rudergerät',
  soccer: 'Fussball', tennis: 'Tennis', skiing: 'Ski', downhillSkiing: 'Ski alpin', crossCountrySkiing: 'Langlauf', snowboarding: 'Snowboard',
  dance: 'Tanzen', boxing: 'Boxen', climbing: 'Klettern', rockClimbing: 'Klettern', coreTraining: 'Core-Training', flexibility: 'Beweglichkeit',
  stretching: 'Dehnen', cooldown: 'Cool-down', mixedCardio: 'Cardio', stairClimbing: 'Treppensteigen', other: 'Training',
};
export const activityName = (type) => ACTIVITY_NAMES[type] || (type ? String(type).replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()) : 'Training');

export function createHealthStore(db) {
  // Tabellen: siehe db.js (health_daily, health_activities)

  function importData(userId, body = {}, ownSourceIds = []) {
    const source = HEALTH_SOURCES.includes(body.source) ? body.source : 'import';
    const res = { checkins: 0, days: 0, activities: 0 };
    const samples = Array.isArray(body.samples) ? body.samples.slice(0, 500) : [];
    const daily = Array.isArray(body.daily) ? body.daily.slice(0, 400) : [];
    const workouts = Array.isArray(body.workouts) ? body.workouts.slice(0, 500) : [];
    tx(db, () => {
      for (const s of samples) {
        if (!validDate(s?.date)) continue;
        const w = num(s.weight, 30, 300), bf = num(s.body_fat, 3, 60);
        if (w == null && bf == null) continue;
        // Ein Eintrag pro Tag und Quelle; spätere Syncs ergänzen/überschreiben die Werte
        db.prepare(`INSERT INTO checkins (user_id, date, weight, body_fat, source, client_id) VALUES (?, ?, ?, ?, ?, ?)
          ON CONFLICT(user_id, client_id) WHERE client_id IS NOT NULL DO UPDATE SET weight = COALESCE(excluded.weight, weight), body_fat = COALESCE(excluded.body_fat, body_fat)`)
          .run(userId, s.date, w, bf, source, `${source}:${s.date}`);
        res.checkins++;
      }
      for (const d of daily) {
        if (!validDate(d?.date)) continue;
        const steps = num(d.steps, 0, 200000), kcal = num(d.active_kcal, 0, 10000), sleep = num(d.sleep_hours, 0, 24), hr = num(d.resting_hr, 20, 150);
        if ([steps, kcal, sleep, hr].every((v) => v == null)) continue;
        db.prepare(`INSERT INTO health_daily (user_id, date, steps, active_kcal, sleep_hours, resting_hr, source) VALUES (?, ?, ?, ?, ?, ?, ?)
          ON CONFLICT(user_id, date) DO UPDATE SET steps = COALESCE(excluded.steps, steps), active_kcal = COALESCE(excluded.active_kcal, active_kcal),
          sleep_hours = COALESCE(excluded.sleep_hours, sleep_hours), resting_hr = COALESCE(excluded.resting_hr, resting_hr), source = excluded.source, updated_at = datetime('now')`)
          .run(userId, d.date, steps == null ? null : Math.round(steps), kcal == null ? null : Math.round(kcal), sleep, hr == null ? null : Math.round(hr), source);
        res.days++;
      }
      for (const w of workouts) {
        const id = str(w?.id, 100);
        const start = str(w?.start, 40);
        const dt = new Date(start);
        if (!id || Number.isNaN(dt.getTime())) continue;
        // Workouts, die diese App selbst in Health geschrieben hat, nicht doppelt zählen
        if (w.source_id && ownSourceIds.includes(String(w.source_id))) continue;
        const dur = num(w.duration_min, 1, 1440);
        if (dur == null) continue;
        const local = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
        const date = validDate(w.date) ? w.date : local;
        const info = db.prepare(`INSERT OR IGNORE INTO health_activities (user_id, ext_id, date, type, started_at, duration_min, kcal, distance_km, source, source_name)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(userId, id, date, str(w.type, 60) || 'other', dt.toISOString(), Math.round(dur),
          num(w.kcal, 0, 10000) == null ? null : Math.round(num(w.kcal, 0, 10000)), num(w.distance_km, 0, 1000), source, str(w.source_name, 80) || null);
        if (info.changes) res.activities++;
      }
    });
    return res;
  }

  const daily = (userId, from, to) => db.prepare('SELECT date, steps, active_kcal, sleep_hours, resting_hr, source FROM health_daily WHERE user_id = ? AND date >= ? AND date <= ? ORDER BY date').all(userId, from, to);
  const activities = (userId, from, to) => db.prepare('SELECT id, date, type, started_at, duration_min, kcal, distance_km, source_name FROM health_activities WHERE user_id = ? AND date >= ? AND date <= ? ORDER BY started_at DESC').all(userId, from, to)
    .map((a) => ({ ...a, name: activityName(a.type) }));
  const hasData = (userId) => !!db.prepare('SELECT 1 FROM health_daily WHERE user_id = ? UNION SELECT 1 FROM health_activities WHERE user_id = ? LIMIT 1').get(userId, userId);

  return { importData, daily, activities, hasData };
}
