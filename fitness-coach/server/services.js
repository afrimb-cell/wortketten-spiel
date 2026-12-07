// Datenzugriff (Repository-Schicht)
import { parse, tx } from './db.js';
import { calcTargets, generateMealPlan } from './engine/nutrition.js';
import { generatePlan, isoDate } from './engine/training.js';

export function createServices(db) {
  const s = {
    db,
    getProfile(userId) {
      const row = db.prepare('SELECT data FROM profiles WHERE user_id = ?').get(userId);
      return row ? parse(row.data, null) : null;
    },
    saveProfile(userId, data) {
      db.prepare(`INSERT INTO profiles (user_id, data, updated_at) VALUES (?, ?, datetime('now'))
        ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`).run(userId, JSON.stringify(data));
      return data;
    },
    currentWeight(userId, profile = s.getProfile(userId)) {
      const row = db.prepare('SELECT weight FROM checkins WHERE user_id = ? AND weight IS NOT NULL ORDER BY date DESC, id DESC LIMIT 1').get(userId);
      return row?.weight ?? profile?.weight;
    },
    // Profil mit aktuellem Gewicht (aus Check-ins) – Grundlage für Berechnungen
    effectiveProfile(userId) {
      const p = s.getProfile(userId);
      if (!p) return null;
      const w = s.currentWeight(userId, p);
      const bf = db.prepare('SELECT body_fat FROM checkins WHERE user_id = ? AND body_fat IS NOT NULL ORDER BY date DESC, id DESC LIMIT 1').get(userId);
      return { ...p, weight: w, bodyFat: bf?.body_fat ?? p.bodyFat };
    },
    targets(userId) {
      const p = s.effectiveProfile(userId);
      return p ? calcTargets(p) : null;
    },
    getActivePlan(userId) {
      const row = db.prepare('SELECT id, data, created_at, reason FROM plans WHERE user_id = ? AND active = 1 ORDER BY id DESC LIMIT 1').get(userId);
      return row ? { id: row.id, ...parse(row.data) } : null;
    },
    savePlan(userId, plan, reason) {
      return tx(db, () => {
        db.prepare('UPDATE plans SET active = 0 WHERE user_id = ?').run(userId);
        const r = db.prepare('INSERT INTO plans (user_id, data, reason) VALUES (?, ?, ?)').run(userId, JSON.stringify(plan), reason || plan.reason || null);
        return { id: Number(r.lastInsertRowid), ...plan };
      });
    },
    updatePlan(planId, plan) {
      const { id, ...data } = plan;
      db.prepare('UPDATE plans SET data = ? WHERE id = ?').run(JSON.stringify(data), planId);
    },
    regeneratePlan(userId, reason) {
      const p = s.effectiveProfile(userId);
      return s.savePlan(userId, generatePlan(p, { reason }), reason);
    },
    getMealPlan(userId) {
      const row = db.prepare('SELECT id, data FROM meal_plans WHERE user_id = ? AND active = 1 ORDER BY id DESC LIMIT 1').get(userId);
      return row ? { id: row.id, ...parse(row.data) } : null;
    },
    saveMealPlan(userId, plan) {
      return tx(db, () => {
        db.prepare('UPDATE meal_plans SET active = 0 WHERE user_id = ?').run(userId);
        const r = db.prepare('INSERT INTO meal_plans (user_id, data) VALUES (?, ?)').run(userId, JSON.stringify(plan));
        return { id: Number(r.lastInsertRowid), ...plan };
      });
    },
    updateMealPlan(id, plan) {
      const { id: _id, ...data } = plan;
      db.prepare('UPDATE meal_plans SET data = ? WHERE id = ?').run(JSON.stringify(data), id);
    },
    regenerateMealPlan(userId) {
      const p = s.effectiveProfile(userId);
      return s.saveMealPlan(userId, generateMealPlan(p, calcTargets(p), Date.now()));
    },
    exerciseHistory(userId, exerciseId, limit = 6) {
      const rows = db.prepare(`SELECT sl.workout_id, sl.date, sl.set_no, sl.weight, sl.reps, sl.duration_s, sl.completed, sl.target_reps
        FROM set_logs sl WHERE sl.user_id = ? AND sl.exercise_id = ? ORDER BY sl.date DESC, sl.workout_id DESC, sl.set_no ASC`).all(userId, exerciseId);
      const map = new Map();
      for (const r of rows) {
        if (!map.has(r.workout_id)) { if (map.size >= limit) break; map.set(r.workout_id, { date: r.date, workoutId: r.workout_id, sets: [] }); }
        map.get(r.workout_id).sets.push(r);
      }
      return [...map.values()];
    },
    workoutsBetween(userId, from, to) {
      return db.prepare('SELECT id, day_key, title, date, duration_min, volume, rating FROM workouts WHERE user_id = ? AND date >= ? AND date <= ? AND finished_at IS NOT NULL ORDER BY date')
        .all(userId, from, to);
    },
    dayNutrition(userId, date) {
      return db.prepare('SELECT COALESCE(SUM(kcal),0) kcal, COALESCE(SUM(protein),0) protein, COALESCE(SUM(carbs),0) carbs, COALESCE(SUM(fat),0) fat, COUNT(*) n FROM food_entries WHERE user_id = ? AND date = ?').get(userId, date);
    },
    nutritionByDay(userId, from, to) {
      return db.prepare(`SELECT date, SUM(kcal) kcal, SUM(protein) protein, SUM(carbs) carbs, SUM(fat) fat, COUNT(*) n
        FROM food_entries WHERE user_id = ? AND date >= ? AND date <= ? GROUP BY date ORDER BY date`).all(userId, from, to);
    },
    water(userId, date) {
      return db.prepare('SELECT COALESCE(SUM(ml),0) ml FROM water_logs WHERE user_id = ? AND date = ?').get(userId, date).ml;
    },
    checkins(userId, limit = 200) {
      return db.prepare('SELECT * FROM checkins WHERE user_id = ? ORDER BY date ASC, id ASC').all(userId).slice(-limit);
    },
    addGoal(userId, key, title) {
      const r = db.prepare('INSERT OR IGNORE INTO goals (user_id, key, title) VALUES (?, ?, ?)').run(userId, key, title);
      return r.changes > 0;
    },
    upsertInsight(userId, ins) {
      db.prepare(`INSERT INTO insights (user_id, type, key, severity, title, message, action, data) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(user_id, key) DO UPDATE SET title = excluded.title, message = excluded.message, severity = excluded.severity,
          action = excluded.action, data = excluded.data`)
        .run(userId, ins.type, ins.key, ins.severity || 'info', ins.title, ins.message, ins.action || null, ins.data ? JSON.stringify(ins.data) : null);
    },
    insights(userId, { includeDismissed = false } = {}) {
      return db.prepare(`SELECT * FROM insights WHERE user_id = ? ${includeDismissed ? '' : 'AND dismissed = 0'} ORDER BY created_at DESC, id DESC LIMIT 30`)
        .all(userId).map((r) => ({ ...r, data: parse(r.data) }));
    },
    today: () => isoDate(new Date()),
  };
  return s;
}
