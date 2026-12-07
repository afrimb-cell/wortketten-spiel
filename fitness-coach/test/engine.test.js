import test from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, EXERCISE_MAP, CATEGORIES } from '../server/data/exercises.js';
import { FOOD_MAP } from '../server/data/foods.js';
import { RECIPES } from '../server/data/recipes.js';
import { generatePlan, progressionSuggestion, weekSchedule, exerciseAllowed, userEquipment } from '../server/engine/training.js';
import { calcTargets, generateMealPlan, shoppingList, foodAllowed } from '../server/engine/nutrition.js';

const base = { name: 'Test', age: 30, sex: 'm', height: 180, weight: 85, target_weight: 78, goal: 'abnehmen', level: 1, job_activity: 'sitzend',
  days_per_week: 3, session_minutes: 60, location: 'gym', equipment: [], injuries: [], diet: 'normal', allergies: [] };

test('Datenintegrität: Alternativen und Zutaten existieren', () => {
  for (const e of EXERCISES) {
    for (const a of e.alt) assert.ok(EXERCISE_MAP[a], `${e.id} -> Alternative ${a} fehlt`);
    assert.ok(CATEGORIES.some((c) => c.id === e.cat), e.id);
    assert.ok(e.steps.length && e.mistakes.length && e.position, e.id);
  }
  const ids = new Set(); for (const e of EXERCISES) { assert.ok(!ids.has(e.id), 'doppelt ' + e.id); ids.add(e.id); }
  for (const r of RECIPES) for (const i of r.ingredients) assert.ok(FOOD_MAP[i.food], `${r.id} -> ${i.food}`);
  for (const c of CATEGORIES) assert.ok(EXERCISES.filter((e) => e.cat === c.id).length >= 5, 'zu wenig Übungen in ' + c.id);
});

test('Kalorienbedarf ist plausibel', () => {
  const t = calcTargets(base);
  assert.ok(t.kcal > 1800 && t.kcal < 2600, String(t.kcal));
  assert.ok(t.kcal < t.tdee);
  assert.ok(t.protein >= 150);
  const bulk = calcTargets({ ...base, goal: 'muskelaufbau' });
  assert.ok(bulk.kcal > t.tdee);
  const lighter = calcTargets({ ...base, weight: 80 });
  assert.ok(lighter.kcal < t.kcal, 'weniger Gewicht => weniger kcal');
});

test('Trainingspläne sind individuell und respektieren Geräte/Verletzungen', () => {
  const variants = [
    { ...base }, { ...base, days_per_week: 4, level: 2, goal: 'muskelaufbau' }, { ...base, days_per_week: 5, level: 2, goal: 'muskelaufbau' },
    { ...base, days_per_week: 5, goal: 'abnehmen' }, { ...base, days_per_week: 6, level: 3, goal: 'kraft', session_minutes: 90 },
    { ...base, location: 'home', equipment: [], days_per_week: 3 }, { ...base, location: 'home', equipment: ['dumbbell', 'bench', 'band', 'mat'], days_per_week: 4 },
    { ...base, injuries: ['knie', 'schulter'], days_per_week: 2, session_minutes: 30 }, { ...base, sex: 'w', weight: 62, goal: 'rekomposition', days_per_week: 3 },
  ];
  const sigs = new Set();
  for (const p of variants) {
    const plan = generatePlan(p);
    const tdays = plan.week.filter((d) => d.type !== 'rest');
    assert.equal(tdays.length, p.days_per_week, JSON.stringify(p));
    for (const d of tdays) {
      assert.ok(d.exercises.length >= 2, `${d.title} hat zu wenige Übungen (${JSON.stringify(p)})`);
      assert.ok(d.warmup.length && d.cooldown.length);
      assert.ok(d.estMinutes <= p.session_minutes + 12, `${d.title} ${d.estMinutes} > ${p.session_minutes}`);
      for (const e of d.exercises) {
        const ex = EXERCISE_MAP[e.exerciseId];
        assert.ok(exerciseAllowed(ex, { ...p, level: 3 }, userEquipment(p)) || ex.cat === 'cardio', `${ex.id} nicht erlaubt für ${JSON.stringify(p)}`);
        assert.ok(!ex.contra.some((c) => (p.injuries || []).includes(c)), `${ex.id} trotz Verletzung`);
      }
    }
    sigs.add(JSON.stringify(plan.week.map((d) => (d.exercises || []).map((e) => e.exerciseId + e.sets + e.weight))));
  }
  assert.equal(sigs.size, variants.length, 'Pläne müssen sich unterscheiden');
});

test('Progression erhöht Gewicht nach Erfolg und reduziert nach Misserfolg', () => {
  const ex = EXERCISE_MAP.bankdruecken;
  const pr = { sets: 3, repsMin: 8, repsMax: 12, weight: 40 };
  const ok = progressionSuggestion(ex, pr, [{ date: '2026-01-02', sets: [1, 2, 3].map(() => ({ weight: 40, reps: 12, completed: 1 })) }]);
  assert.equal(ok.weight, 42.5); assert.equal(ok.status, 'progress');
  const fail = [{ sets: [{ weight: 40, reps: 5 }, { weight: 40, reps: 4 }, { weight: 40, reps: 4 }] }, { sets: [{ weight: 40, reps: 6 }, { weight: 40, reps: 5 }, { weight: 40, reps: 5 }] }];
  const f = progressionSuggestion(ex, pr, fail);
  assert.equal(f.status, 'deload'); assert.ok(f.weight < 40); assert.ok(f.suggestAlternative);
});

test('Verpasste Einheit wird verschoben', () => {
  const plan = generatePlan(base); // Mo, Mi, Fr
  const thursday = new Date('2026-12-10T10:00:00'); // Donnerstag
  const s = weekSchedule(plan, [{ date: '2026-12-07', day_key: plan.week[0].key }], thursday);
  assert.equal(s.days[0].status, 'done');
  assert.equal(s.days[2].status, 'moved');
  assert.ok(s.adjustments.length >= 1);
  assert.ok(s.days.some((d) => d.moved && d.dow >= 3));
});

test('Ernährungsplan respektiert vegan + Allergien', () => {
  const p = { ...base, diet: 'vegan', allergies: ['gluten', 'soja'] };
  const t = calcTargets(p);
  const mp = generateMealPlan(p, t, 42);
  assert.equal(mp.days.length, 7);
  for (const d of mp.days) {
    assert.ok(Object.keys(d.meals).length >= 3, 'zu wenige Mahlzeiten ' + d.dayName);
    for (const m of Object.values(d.meals)) for (const i of m.ingredients) assert.ok(foodAllowed(FOOD_MAP[i.food], p), `${i.food} in ${m.name}`);
    assert.ok(Math.abs(d.totals.kcal - t.kcal) / t.kcal < 0.25, `${d.dayName}: ${d.totals.kcal} vs ${t.kcal}`);
  }
  const list = shoppingList(mp);
  assert.ok(list.length > 3);
  const veg = generateMealPlan({ ...base, diet: 'vegetarisch' }, calcTargets(base), 1);
  for (const d of veg.days) for (const m of Object.values(d.meals)) for (const i of m.ingredients) assert.notEqual(FOOD_MAP[i.food].diet, 'meat');
});
