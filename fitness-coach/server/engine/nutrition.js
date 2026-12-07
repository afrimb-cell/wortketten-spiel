// Ernährungs-Engine: Kalorienbedarf, Makros, Wochen-Ernährungsplan, Lebensmitteltausch, Einkaufsliste
import { FOODS, FOOD_MAP, dietAllows, GROUP_NAMES } from '../data/foods.js';
import { RECIPES, RECIPE_MAP, MEAL_NAMES } from '../data/recipes.js';

export const GOALS = {
  muskelaufbau: 'Muskelaufbau',
  abnehmen: 'Körperfett reduzieren',
  rekomposition: 'Muskeln aufbauen & Fett verlieren',
  kraft: 'Maximalkraft steigern',
  fitness: 'Fitter & ausdauernder werden',
  gesundheit: 'Gesundheit & Wohlbefinden',
};

const JOB_FACTOR = { sitzend: 1.2, gemischt: 1.3, stehend: 1.4, koerperlich: 1.55, schwer: 1.7 };

export const round = (v, step = 1) => Math.round(v / step) * step;

export function bmr(p) {
  const w = Number(p.weight);
  if (p.bodyFat && p.bodyFat > 3 && p.bodyFat < 60) {
    const lbm = w * (1 - p.bodyFat / 100);
    return 370 + 21.6 * lbm; // Katch-McArdle
  }
  const base = 10 * w + 6.25 * Number(p.height) - 5 * Number(p.age);
  const sexAdj = p.sex === 'm' ? 5 : p.sex === 'w' ? -161 : -78;
  return base + sexAdj; // Mifflin-St Jeor
}

export function activityFactor(p) {
  let f = JOB_FACTOR[p.job_activity] ?? 1.3;
  // Alltagsschritte
  if (p.daily_steps >= 10000) f += 0.05;
  else if (p.daily_steps && p.daily_steps < 4000) f -= 0.03;
  // Training: ca. 5 kcal/kg/h für Krafttraining verteilt über die Woche
  const hours = ((p.days_per_week || 3) * (p.session_minutes || 60)) / 60;
  f += Math.min(0.35, hours * 0.035);
  return Math.round(f * 1000) / 1000;
}

export function calcTargets(p) {
  const w = Number(p.weight);
  const b = bmr(p);
  const af = activityFactor(p);
  const tdee = b * af;
  let factor = 1;
  switch (p.goal) {
    case 'abnehmen': factor = 0.8; break;
    case 'muskelaufbau': factor = 1.1; break;
    case 'rekomposition': factor = 0.95; break;
    case 'kraft': factor = 1.05; break;
    default: factor = 1;
  }
  let kcal = tdee * factor + (Number(p.kcal_adjust) || 0);
  const minKcal = p.sex === 'w' ? 1300 : 1500;
  kcal = Math.max(kcal, minKcal, b * 0.95);

  // Referenzgewicht für Protein bei Übergewicht
  const hM = Number(p.height) / 100;
  const bmi = w / (hM * hM);
  const refWeight = bmi > 28 ? Math.max(Number(p.target_weight) || 0, 25 * hM * hM) : w;
  const pPerKg = { abnehmen: 2.0, rekomposition: 2.1, muskelaufbau: 1.9, kraft: 1.9, fitness: 1.6, gesundheit: 1.4 }[p.goal] ?? 1.6;
  const protein = refWeight * pPerKg;
  const fat = Math.max(0.8 * refWeight, (kcal * (p.goal === 'abnehmen' ? 0.27 : 0.28)) / 9);
  const carbs = Math.max(50, (kcal - protein * 4 - fat * 9) / 4);
  kcal = protein * 4 + fat * 9 + carbs * 4;
  const water = Math.round((w * 35 + ((p.days_per_week || 3) / 7) * 600) / 50) * 50;

  return {
    bmr: round(b), tdee: round(tdee), activityFactor: af,
    kcal: round(kcal, 10), protein: round(protein), carbs: round(carbs), fat: round(fat),
    fiber: round((kcal / 1000) * 14), water,
    bmi: Math.round(bmi * 10) / 10,
    deficit: round(kcal - tdee, 10),
    basedOnWeight: w,
  };
}

/* ---------------- Lebensmittelfilter ---------------- */
export function foodAllowed(food, p) {
  if (!food) return false;
  if (!dietAllows(p.diet || 'normal', food.diet)) return false;
  const allergies = p.allergies || [];
  if (food.allergens.some((a) => allergies.includes(a))) return false;
  const dislikes = (p.dislikes || []).map((d) => d.toLowerCase());
  if (dislikes.some((d) => d && food.name.toLowerCase().includes(d))) return false;
  return true;
}

const COMPAT = { dairy: ['dairy', 'drink', 'protein'], drink: ['drink', 'dairy'], protein: ['protein', 'dairy'] };

export function substituteCandidates(foodId, p, { limit = 6 } = {}) {
  const orig = FOOD_MAP[foodId];
  if (!orig) return [];
  const groups = COMPAT[orig.group] || [orig.group];
  const ratio = (x) => [x.protein * 4 / Math.max(x.kcal, 1), x.carbs * 4 / Math.max(x.kcal, 1), x.fat * 9 / Math.max(x.kcal, 1)];
  const o = ratio(orig);
  return FOODS.filter((x) => x.id !== orig.id && groups.includes(x.group) && foodAllowed(x, p) && (!x.noSub || orig.noSub))
    .map((x) => {
      const rr = ratio(x);
      const dist = Math.hypot(rr[0] - o[0], rr[1] - o[1], rr[2] - o[2]) + (x.group === orig.group ? 0 : 0.15);
      return { food: x, dist };
    })
    .sort((a, b) => a.dist - b.dist)
    .slice(0, limit)
    .map((x) => x.food);
}

// Menge so umrechnen, dass die Kalorien ungefähr gleich bleiben
export function equivalentGrams(fromId, toId, grams) {
  const a = FOOD_MAP[fromId], b = FOOD_MAP[toId];
  if (!a || !b) return grams;
  if (a.kcal < 15 || b.kcal < 15) return grams; // Gemüse: gleiche Menge
  const g = (grams * a.kcal) / b.kcal;
  return Math.max(5, Math.min(grams * 3, round(g, 5)));
}

export function nutrientsFor(ingredients) {
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const ing of ingredients) {
    const fd = FOOD_MAP[ing.food];
    if (!fd) continue;
    const k = ing.g / 100;
    t.kcal += fd.kcal * k; t.protein += fd.protein * k; t.carbs += fd.carbs * k; t.fat += fd.fat * k;
  }
  return { kcal: round(t.kcal), protein: round(t.protein, 0.1), carbs: round(t.carbs, 0.1), fat: round(t.fat, 0.1) };
}

// Rezept an Ernährungsform/Allergien anpassen (Zutaten tauschen). Gibt null zurück, wenn nicht möglich.
export function adaptRecipe(recipe, p) {
  const swaps = [];
  const ingredients = [];
  for (const ing of recipe.ingredients) {
    const fd = FOOD_MAP[ing.food];
    if (foodAllowed(fd, p)) { ingredients.push({ ...ing }); continue; }
    const cand = substituteCandidates(ing.food, p, { limit: 1 })[0];
    if (!cand) {
      // Nebensächliche Zutaten (wenig Kalorien) dürfen weggelassen werden
      if (fd && (fd.kcal * ing.g) / 100 < 40) { swaps.push({ from: ing.food, to: null }); continue; }
      return null;
    }
    ingredients.push({ food: cand.id, g: equivalentGrams(ing.food, cand.id, ing.g) });
    swaps.push({ from: ing.food, to: cand.id });
  }
  const mainSwap = swaps.find((sw) => sw.to && FOOD_MAP[sw.from]?.group === 'protein');
  const name = mainSwap ? `${recipe.name} (Variante mit ${FOOD_MAP[mainSwap.to].name.replace(/\s*\(.*\)/, '')})` : recipe.name;
  return { ...recipe, name, ingredients, adapted: swaps.length > 0, swaps };
}

/* ---------------- Ernährungsplan ---------------- */
export const MEAL_SPLIT = { fruehstueck: 0.25, mittag: 0.35, abend: 0.3, snack: 0.1 };
const DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];

function seededRandom(seed) {
  let s = seed % 2147483647; if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const isProteinRich = (fd) => fd && ((fd.protein * 4) / Math.max(fd.kcal, 1) >= 0.3 || fd.group === 'protein');
const isFixed = (fd) => !fd || ['veg', 'fruit', 'other', 'drink'].includes(fd.group) && !isProteinRich(fd);

// Rezept so skalieren, dass Kalorien- UND Eiweissziel der Mahlzeit möglichst genau getroffen werden:
// Eiweissquellen (Faktor a) und übrige Energieträger (Faktor b) werden getrennt skaliert.
export function scaleRecipe(recipe, targetKcal, targetProtein = null) {
  let Kp = 0, Pp = 0, Kc = 0, Pc = 0, Kf = 0, Pf = 0;
  for (const i of recipe.ingredients) {
    const fd = FOOD_MAP[i.food];
    if (!fd) continue;
    const k = (fd.kcal * i.g) / 100, pr = (fd.protein * i.g) / 100;
    if (isProteinRich(fd)) { Kp += k; Pp += pr; } else if (isFixed(fd)) { Kf += k; Pf += pr; } else { Kc += k; Pc += pr; }
  }
  const clampA = (v) => Math.max(0.6, Math.min(2.6, v));
  const clampB = (v) => Math.max(0.35, Math.min(2.2, v));
  let a = 1, b = 1;
  const total = Kp + Kc + Kf;
  if (targetProtein && Kp > 0 && Kc > 0) {
    const det = Kp * Pc - Kc * Pp;
    if (Math.abs(det) > 1e-6) {
      a = ((targetKcal - Kf) * Pc - Kc * (targetProtein - Pf)) / det;
      b = (Kp * (targetProtein - Pf) - Pp * (targetKcal - Kf)) / det;
    }
    a = clampA(a);
    b = clampB((targetKcal - Kf - a * Kp) / Kc);
    // Kalorien haben Vorrang: falls noch zu hoch, Eiweissquellen zurücknehmen
    const k = a * Kp + b * Kc + Kf;
    if (k > targetKcal * 1.05) a = Math.max(0.6, (targetKcal - Kf - b * Kc) / Kp);
  } else {
    a = b = Math.max(0.6, Math.min(2.2, targetKcal / Math.max(total, 1)));
  }
  // Gemüse/Früchte moderat mitskalieren
  const f = Math.max(0.8, Math.min(1.5, targetKcal / Math.max(total, 1)));
  const ingredients = recipe.ingredients.map((i) => {
    const fd = FOOD_MAP[i.food];
    const factor = isProteinRich(fd) ? a : isFixed(fd) ? f : b;
    let g = i.g * factor;
    g = g < 20 ? Math.max(2, round(g, 1)) : round(g, 5);
    return { food: i.food, name: fd?.name ?? i.food, g, group: fd?.group };
  });
  return { factor: Math.round(((a + b) / 2) * 100) / 100, ingredients, nutrients: nutrientsFor(ingredients) };
}

export function buildMeal(recipeLike, targetKcal, targetProtein = null) {
  const scaled = scaleRecipe(recipeLike, targetKcal, targetProtein);
  return {
    recipeId: recipeLike.id, name: recipeLike.name, emoji: recipeLike.emoji, minutes: recipeLike.minutes,
    adapted: !!recipeLike.adapted, steps: recipeLike.steps, meal: recipeLike.meal,
    targetKcal: round(targetKcal), targetProtein: targetProtein ? round(targetProtein) : null, ...scaled,
  };
}

export function availableRecipes(p, meal) {
  return RECIPES.filter((r) => r.meal === meal)
    .map((r) => adaptRecipe(r, p))
    .filter(Boolean);
}

export function generateMealPlan(p, targets, seed = Date.now()) {
  const rnd = seededRandom(Math.floor(seed) % 100000 + 7);
  const meals = Object.keys(MEAL_SPLIT);
  const pools = Object.fromEntries(meals.map((m) => [m, availableRecipes(p, m)]));
  const highProtein = ['abnehmen', 'rekomposition', 'muskelaufbau', 'kraft'].includes(p.goal);
  // Sortierung: Original-Rezepte (nicht angepasst) bevorzugen, bei Proteinziel nach Proteindichte
  for (const m of meals) {
    pools[m] = pools[m]
      .map((r) => {
        const n = nutrientsFor(r.ingredients);
        const pd = (n.protein * 4) / Math.max(n.kcal, 1);
        return { r, score: (r.adapted ? 0 : 1) + (highProtein ? pd : 0) + rnd() * 0.25 };
      })
      .sort((a, b) => b.score - a.score)
      .map((x) => x.r);
  }
  const days = DAYS.map((dayName, d) => {
    const dayMeals = {};
    for (const m of meals) {
      const pool = pools[m];
      if (!pool.length) continue;
      const recipe = pool[(d + Math.floor(d / pool.length)) % pool.length];
      dayMeals[m] = buildMeal(recipe, targets.kcal * MEAL_SPLIT[m], targets.protein * MEAL_SPLIT[m]);
    }
    normalizeDay(dayMeals, targets.kcal);
    topUpProtein(dayMeals, targets, p);
    return { day: d, dayName, meals: dayMeals, totals: sumDay(dayMeals) };
  });
  return { createdAt: new Date().toISOString(), targets: { kcal: targets.kcal, protein: targets.protein, carbs: targets.carbs, fat: targets.fat }, diet: p.diet || 'normal', days };
}

// Fehlt viel Eiweiss (z. B. vegan + Allergien), Proteinpulver zum Snack ergänzen und Tag erneut trimmen
function topUpProtein(dayMeals, targets, p) {
  const t = sumDay(dayMeals);
  const missing = targets.protein - t.protein;
  if (missing < targets.protein * 0.12 || !dayMeals.snack) return;
  const powder = ['protein_pulver', 'protein_vegan'].map((id) => FOOD_MAP[id]).find((f) => foodAllowed(f, p));
  if (!powder) return;
  const g = Math.min(40, round((missing / powder.protein) * 100, 5));
  const snack = dayMeals.snack;
  const existing = snack.ingredients.find((i) => i.food === powder.id);
  if (existing) existing.g += g; else snack.ingredients.push({ food: powder.id, name: powder.name, g, group: powder.group });
  snack.nutrients = nutrientsFor(snack.ingredients);
  snack.note = 'Proteinpulver ergänzt, um dein Eiweissziel zu erreichen.';
  normalizeDay(dayMeals, targets.kcal);
}

// Tagessumme auf das Kalorienziel trimmen (alle Mengen proportional)
function normalizeDay(dayMeals, kcal) {
  const total = sumDay(dayMeals).kcal;
  if (!total || Math.abs(total - kcal) / kcal < 0.04) return;
  const f = Math.max(0.7, Math.min(1.3, kcal / total));
  for (const m of Object.values(dayMeals)) {
    m.ingredients = m.ingredients.map((i) => ({ ...i, g: i.g * f < 20 ? Math.max(2, round(i.g * f, 1)) : round(i.g * f, 5) }));
    m.nutrients = nutrientsFor(m.ingredients);
  }
}

export function sumDay(dayMeals) {
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0 };
  for (const m of Object.values(dayMeals)) {
    t.kcal += m.nutrients.kcal; t.protein += m.nutrients.protein; t.carbs += m.nutrients.carbs; t.fat += m.nutrients.fat;
  }
  return { kcal: round(t.kcal), protein: round(t.protein), carbs: round(t.carbs), fat: round(t.fat) };
}

export function swapIngredient(plan, dayIdx, meal, foodId, newFoodId, p) {
  const day = plan.days[dayIdx];
  const m = day?.meals?.[meal];
  if (!m) throw new Error('Mahlzeit nicht gefunden');
  const nf = FOOD_MAP[newFoodId];
  if (!nf || !foodAllowed(nf, p)) throw new Error('Lebensmittel nicht erlaubt');
  m.ingredients = m.ingredients.map((i) => (i.food === foodId
    ? { food: nf.id, name: nf.name, g: equivalentGrams(foodId, nf.id, i.g), group: nf.group } : i));
  m.nutrients = nutrientsFor(m.ingredients);
  m.adapted = true;
  day.totals = sumDay(day.meals);
  return plan;
}

export function swapRecipe(plan, dayIdx, meal, recipeId, p) {
  const day = plan.days[dayIdx];
  const old = day?.meals?.[meal];
  const base = RECIPE_MAP[recipeId];
  if (!day || !base || base.meal !== meal) throw new Error('Rezept passt nicht');
  const adapted = adaptRecipe(base, p);
  if (!adapted) throw new Error('Rezept passt nicht zu deinen Ernährungsvorgaben');
  day.meals[meal] = buildMeal(adapted, old?.targetKcal ?? plan.targets.kcal * MEAL_SPLIT[meal], old?.targetProtein ?? plan.targets.protein * MEAL_SPLIT[meal]);
  day.totals = sumDay(day.meals);
  return plan;
}

export function shoppingList(plan, dayIdxs = null) {
  const agg = new Map();
  for (const day of plan.days) {
    if (dayIdxs && !dayIdxs.includes(day.day)) continue;
    for (const m of Object.values(day.meals)) {
      for (const i of m.ingredients) agg.set(i.food, (agg.get(i.food) || 0) + i.g);
    }
  }
  const groups = {};
  for (const [foodId, g] of agg) {
    const fd = FOOD_MAP[foodId];
    if (!fd) continue;
    const key = fd.group;
    (groups[key] ||= []).push({
      food: foodId, name: fd.name, grams: round(g, g > 200 ? 50 : 10),
      pieces: fd.unit ? Math.ceil(g / fd.unit) : null,
    });
  }
  const order = ['protein', 'dairy', 'veg', 'fruit', 'carb', 'fat', 'drink', 'snack', 'other'];
  return order.filter((k) => groups[k]).map((k) => ({ group: k, name: GROUP_NAMES[k], items: groups[k].sort((a, b) => a.name.localeCompare(b.name, 'de')) }));
}

// Eiweissreiche Lebensmittel, die zu den Vorgaben passen
export function proteinSuggestions(p, n = 6) {
  return FOODS.filter((f) => foodAllowed(f, p) && f.protein >= 8 && !['snack', 'drink'].includes(f.group))
    .map((f) => ({ f, d: (f.protein * 4) / f.kcal }))
    .sort((a, b) => b.d - a.d)
    .slice(0, n)
    .map(({ f }) => ({ id: f.id, name: f.name, protein: f.protein, kcal: f.kcal }));
}

export { MEAL_NAMES, DAYS };
