// Trainings-Engine: individuelle Trainingspläne, Gewichtsvorschläge, Progression, Wochenanpassung
import { EXERCISES, EXERCISE_MAP, WARMUPS, STRETCHES, GYM_EQUIPMENT, CATEGORIES } from '../data/exercises.js';

export const DAY_NAMES = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag', 'Sonntag'];
const CAT_NAME = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.name]));

const DEFAULT_DAYS = {
  1: [0], 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 5: [0, 1, 3, 4, 5], 6: [0, 1, 2, 3, 4, 5], 7: [0, 1, 2, 3, 4, 5, 6],
};

// Slot = { cats: [...], compound?: true|false, prefer?: [ids], prio: 1 (wichtig) .. 3 (optional) }
const S = (cats, compound, prio = 1, prefer = []) => ({ cats: [].concat(cats), compound, prio, prefer });
const TEMPLATES = {
  fullA: { title: 'Ganzkörper A', focus: ['beine', 'brust', 'ruecken'], slots: [
    S('beine', true, 1, ['kniebeuge_lh', 'goblet_squat', 'beinpresse', 'kniebeuge_kg']), S('brust', true, 1, ['bankdruecken', 'kh_bankdruecken', 'liegestuetz']),
    S('ruecken', true, 1, ['latzug', 'klimmzug', 'kh_rudern', 'band_rudern', 'tisch_rudern']), S('schultern', true, 2), S('gesaess', null, 2, ['hip_thrust', 'glute_bridge']), S('bauch', null, 2, ['plank']), S('bizeps', false, 3), S('trizeps', false, 3)] },
  fullB: { title: 'Ganzkörper B', focus: ['beine', 'schultern', 'ruecken'], slots: [
    S(['beine'], true, 1, ['rumaenisches_lh', 'rumaenisches_kh', 'kreuzheben']), S('schultern', true, 1), S('ruecken', true, 1, ['langhantelrudern', 'kabelrudern', 'kh_rudern', 'tisch_rudern']),
    S('brust', true, 2, ['schraegbank_kh', 'schraegbank_lh', 'liegestuetz_erhoeht', 'liegestuetz']), S('beine', true, 2, ['ausfallschritt', 'bulgarian_split', 'kh_ausfallschritt']), S('bauch', null, 2, ['deadbug', 'crunch']), S('trizeps', false, 3), S('bizeps', false, 3)] },
  fullC: { title: 'Ganzkörper C', focus: ['gesaess', 'brust', 'ruecken'], slots: [
    S('gesaess', true, 1, ['hip_thrust', 'kh_hip_thrust', 'kb_swing', 'glute_bridge']), S('brust', true, 1, ['kh_bankdruecken', 'dips', 'liegestuetz']), S('ruecken', true, 1, ['klimmzug', 'negativ_klimmzug', 'band_klimmzug', 'latzug']),
    S('beine', true, 2, ['goblet_squat', 'beinpresse', 'step_up']), S('schultern', false, 2, ['seitheben', 'face_pull']), S('bauch', null, 2), S('ganzkoerper', null, 3)] },
  upperA: { title: 'Oberkörper A', focus: ['brust', 'ruecken', 'schultern'], slots: [
    S('brust', true, 1, ['bankdruecken', 'kh_bankdruecken', 'liegestuetz']), S('ruecken', true, 1, ['langhantelrudern', 'kh_rudern', 'kabelrudern']), S('schultern', true, 1),
    S('ruecken', true, 2, ['latzug', 'klimmzug', 'band_latzug']), S('schultern', false, 2, ['seitheben', 'band_seitheben']), S('bizeps', false, 2), S('trizeps', false, 2), S('brust', false, 3)] },
  upperB: { title: 'Oberkörper B', focus: ['ruecken', 'brust', 'schultern'], slots: [
    S('ruecken', true, 1, ['klimmzug', 'negativ_klimmzug', 'latzug']), S('brust', true, 1, ['schraegbank_kh', 'schraegbank_lh', 'liegestuetz_erhoeht']), S('ruecken', true, 1, ['kabelrudern', 'kh_rudern', 'tisch_rudern']),
    S('schultern', false, 2, ['seitheben', 'face_pull', 'reverse_fly']), S('brust', false, 2), S('trizeps', false, 2), S('bizeps', false, 2)] },
  lowerA: { title: 'Unterkörper A', focus: ['beine', 'gesaess', 'bauch'], slots: [
    S('beine', true, 1, ['kniebeuge_lh', 'goblet_squat', 'kniebeuge_kg']), S('beine', true, 1, ['rumaenisches_lh', 'rumaenisches_kh']), S('beine', null, 2, ['beinpresse', 'ausfallschritt', 'bulgarian_split']),
    S('beine', false, 2, ['beinbeuger', 'beinstrecker']), S('beine', false, 3, ['wadenheben', 'wadenheben_kh']), S('bauch', null, 2)] },
  lowerB: { title: 'Unterkörper B', focus: ['gesaess', 'beine', 'bauch'], slots: [
    S('ruecken', true, 1, ['kreuzheben', 'rumaenisches_kh']), S('gesaess', true, 1, ['hip_thrust', 'kh_hip_thrust', 'glute_bridge']), S('beine', true, 1, ['bulgarian_split', 'kh_ausfallschritt', 'ausfallschritt', 'step_up']),
    S('beine', false, 2, ['beinstrecker', 'beinbeuger', 'wandsitzen']), S('gesaess', false, 3, ['band_walk', 'seitliches_beinheben', 'kickback_kabel']), S('bauch', null, 2)] },
  push: { title: 'Push – Brust, Schultern & Trizeps', focus: ['brust', 'schultern', 'trizeps'], slots: [
    S('brust', true, 1, ['bankdruecken', 'kh_bankdruecken', 'liegestuetz']), S('schultern', true, 1), S('brust', true, 1, ['schraegbank_kh', 'schraegbank_lh', 'dips']),
    S('schultern', false, 2, ['seitheben']), S('brust', false, 2, ['kabelzug_crossover', 'fliegende_kh', 'butterfly']), S('trizeps', false, 2), S('trizeps', false, 3)] },
  pull: { title: 'Pull – Rücken & Bizeps', focus: ['ruecken', 'bizeps'], slots: [
    S('ruecken', true, 1, ['klimmzug', 'latzug', 'negativ_klimmzug']), S('ruecken', true, 1, ['langhantelrudern', 'kh_rudern', 'kabelrudern']), S('ruecken', true, 2, ['kabelrudern', 'kh_rudern', 'tisch_rudern']),
    S('schultern', false, 2, ['face_pull', 'reverse_fly', 'band_pull_apart']), S('bizeps', false, 1), S('bizeps', false, 2, ['hammer_curl'])] },
  legs: { title: 'Beine & Bauch', focus: ['beine', 'gesaess', 'bauch'], slots: [
    S('beine', true, 1, ['kniebeuge_lh', 'goblet_squat', 'kniebeuge_kg']), S('beine', true, 1, ['rumaenisches_lh', 'rumaenisches_kh']), S('gesaess', true, 2, ['hip_thrust', 'glute_bridge']),
    S('beine', null, 2, ['beinpresse', 'bulgarian_split', 'ausfallschritt']), S('beine', false, 3, ['beinbeuger', 'beinstrecker']), S('beine', false, 3, ['wadenheben']), S('bauch', null, 2), S('bauch', null, 3)] },
  chestTri: { title: 'Brust & Trizeps', focus: ['brust', 'trizeps'], slots: [
    S('brust', true, 1, ['bankdruecken', 'kh_bankdruecken', 'liegestuetz']), S('brust', true, 1, ['schraegbank_kh', 'schraegbank_lh', 'liegestuetz_erhoeht']), S('brust', false, 2),
    S('brust', true, 3, ['dips', 'brustpresse']), S('trizeps', false, 1), S('trizeps', false, 2)] },
  backBi: { title: 'Rücken & Bizeps', focus: ['ruecken', 'bizeps'], slots: [
    S('ruecken', true, 1, ['klimmzug', 'latzug', 'negativ_klimmzug', 'band_latzug']), S('ruecken', true, 1, ['langhantelrudern', 'kh_rudern', 'band_rudern']), S('ruecken', true, 2, ['kabelrudern', 'tisch_rudern']),
    S('ruecken', false, 3, ['hyperextension', 'superman']), S('bizeps', false, 1), S('bizeps', false, 2)] },
  shoulderArms: { title: 'Schultern & Arme', focus: ['schultern', 'bizeps', 'trizeps'], slots: [
    S('schultern', true, 1), S('schultern', false, 1, ['seitheben']), S('schultern', false, 2, ['face_pull', 'reverse_fly', 'band_pull_apart']),
    S('bizeps', false, 1), S('trizeps', false, 1), S('bizeps', false, 3), S('trizeps', false, 3)] },
  cardio: { title: 'Cardio & Rumpf', focus: ['cardio', 'bauch'], cardioMain: true, slots: [S('bauch', null, 2), S('bauch', null, 3), S('ganzkoerper', null, 3)] },
};

const SPLITS = {
  1: { name: 'Ganzkörper', days: ['fullA'] },
  2: { name: 'Ganzkörper (2×)', days: ['fullA', 'fullB'] },
  3: { name: 'Ganzkörper A/B/C', days: ['fullA', 'fullB', 'fullC'] },
  4: { name: 'Oberkörper / Unterkörper', days: ['upperA', 'lowerA', 'upperB', 'lowerB'] },
  5: { name: 'Muskelgruppen-Split', days: ['chestTri', 'backBi', 'legs', 'shoulderArms', 'cardio'] },
  '5s': { name: 'Oberkörper/Unterkörper + Push/Pull/Beine', days: ['upperA', 'lowerA', 'push', 'pull', 'legs'] },
  6: { name: 'Push / Pull / Beine (2×)', days: ['push', 'pull', 'legs', 'push', 'pull', 'legs'] },
};

export function userEquipment(p) {
  if (p.location === 'gym') return new Set([...GYM_EQUIPMENT]);
  return new Set(p.equipment || []);
}

export function exerciseAllowed(ex, p, equip = userEquipment(p)) {
  if (!ex.equip.every((e) => equip.has(e) || (e === 'mat'))) return false; // Matte nie zwingend
  const inj = p.injuries || [];
  if (ex.contra.some((c) => inj.includes(c))) return false;
  if (ex.level > (p.level || 1) + (p.level >= 2 ? 1 : 0)) return false;
  return true;
}

function setsReps(goal, ex, level) {
  const compound = ex.compound;
  if (ex.load === 'time') {
    if (ex.cat === 'cardio') return { sets: 1, repsMin: null, repsMax: null, durationS: 20 * 60, rest: 0 };
    return { sets: 3, repsMin: null, repsMax: null, durationS: level === 1 ? 30 : level === 2 ? 45 : 60, rest: 45 };
  }
  let r;
  switch (goal) {
    case 'kraft': r = compound ? { sets: 5, repsMin: 3, repsMax: 6, rest: 180 } : { sets: 3, repsMin: 8, repsMax: 12, rest: 90 }; break;
    case 'muskelaufbau': r = compound ? { sets: 4, repsMin: 6, repsMax: 10, rest: 120 } : { sets: 3, repsMin: 10, repsMax: 15, rest: 75 }; break;
    case 'rekomposition': r = compound ? { sets: 4, repsMin: 8, repsMax: 12, rest: 90 } : { sets: 3, repsMin: 10, repsMax: 15, rest: 60 }; break;
    case 'abnehmen': r = compound ? { sets: 3, repsMin: 10, repsMax: 12, rest: 75 } : { sets: 3, repsMin: 12, repsMax: 15, rest: 60 }; break;
    default: r = compound ? { sets: 3, repsMin: 8, repsMax: 12, rest: 90 } : { sets: 3, repsMin: 12, repsMax: 15, rest: 60 };
  }
  if (level === 1 && r.sets > 3) r.sets -= 1;
  if (level === 3 && compound && r.sets < 5) r.sets += 1;
  if (ex.load === 'bw' && !compound) { r.repsMin = Math.max(r.repsMin, 10); r.repsMax = Math.max(r.repsMax, 20); }
  if (ex.load === 'bw' && compound && level === 1) { r.repsMin = Math.min(r.repsMin, 6); }
  return { ...r, durationS: null };
}

const LEVEL_FACTOR = { 1: 1, 2: 1.4, 3: 1.8 };
const LOWER = new Set(['beine', 'gesaess']);

export function roundLoad(ex, w) {
  if (w == null) return null;
  if (ex.load === 'bb') return Math.max(20, Math.round(w / 2.5) * 2.5);
  if (ex.load === 'db') return w <= 10 ? Math.max(1, Math.round(w)) : Math.round(w / 2) * 2;
  if (ex.load === 'kb') return Math.max(4, Math.round(w / 4) * 4);
  return Math.max(2.5, Math.round(w / 2.5) * 2.5);
}

export function startWeight(ex, p) {
  if (!ex.ratio || ['bw', 'band', 'time'].includes(ex.load)) return null;
  const bw = Number(p.weight) || 75;
  let sexF = 1;
  if (p.sex === 'w') sexF = LOWER.has(ex.cat) || ex.id.includes('kreuzheben') ? 0.75 : 0.55;
  else if (p.sex !== 'm') sexF = 0.8;
  const ageF = p.age > 60 ? 0.8 : p.age > 50 ? 0.9 : 1;
  return roundLoad(ex, ex.ratio * bw * (LEVEL_FACTOR[p.level] || 1) * sexF * ageF);
}

function estimateMinutes(list) {
  let sec = 0;
  for (const e of list) {
    if (e.durationS && e.sets === 1) sec += e.durationS + 60;
    else if (e.durationS) sec += e.sets * (e.durationS + e.rest);
    else sec += e.sets * (40 + e.rest) + 60; // 60 s Umbau
  }
  return Math.round(sec / 60);
}

function pickExercise(slot, p, equip, used, variant) {
  const cands = EXERCISES.filter((e) => slot.cats.includes(e.cat) && !used.has(e.id) && exerciseAllowed(e, p, equip)
    && (slot.compound == null || e.compound === slot.compound) && e.cat !== 'cardio');
  if (!cands.length) return null;
  const level = p.level || 1;
  const scored = cands.map((e) => {
    let s = 0;
    const pi = slot.prefer.indexOf(e.id);
    if (pi >= 0) s += 10 - pi;
    s -= Math.abs(e.level - level) * 1.5;
    if (p.location === 'gym' && ['bb', 'db', 'cable', 'machine'].includes(e.load)) s += 1;
    if (p.location !== 'gym' && e.load === 'bw') s += 0.5;
    // Abwechslung zwischen gleichen Vorlagen (z. B. 2× Push)
    s += ((hash(e.id) + variant * 7) % 5) * 0.2;
    return { e, s };
  }).sort((a, b) => b.s - a.s);
  const pick = variant > 0 && scored.length > 1 && slot.prio > 1 ? scored[Math.min(variant, scored.length - 1)] : scored[0];
  return pick.e;
}

function hash(s) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; }

function prescription(ex, p) {
  const sr = setsReps(p.goal, ex, p.level || 1);
  return {
    exerciseId: ex.id, name: ex.name, cat: ex.cat, ...sr,
    weight: startWeight(ex, p), load: ex.load,
  };
}

function cardioBlock(p, equip, minutes) {
  const prefer = ['laufband', 'velo', 'rudergeraet', 'joggen', 'zuegiges_gehen', 'hiit_intervall', 'hampelmann'];
  const ex = prefer.map((id) => EXERCISE_MAP[id]).find((e) => e && exerciseAllowed(e, p, equip)
    && (p.location === 'gym' || e.equip.length === 0 || e.equip.every((x) => equip.has(x))));
  if (!ex) return null;
  const pr = prescription(ex, p);
  pr.durationS = minutes * 60; pr.sets = 1; pr.rest = 0;
  pr.notes = p.goal === 'abnehmen' ? 'Zone 2: Du kannst dich noch unterhalten.' : 'Moderates Tempo, gleichmässig.';
  return pr;
}

export function buildDay(templateKey, p, variant = 0) {
  const t = TEMPLATES[templateKey];
  const equip = userEquipment(p);
  const budget = Math.max(20, (p.session_minutes || 60) - 10); // 10 Min. für Aufwärmen + Dehnen
  const used = new Set();
  let exercises = [];
  if (t.cardioMain) {
    const c = cardioBlock(p, equip, Math.min(40, Math.round(budget * 0.65)));
    if (c) exercises.push(c);
  }
  for (const slot of t.slots) {
    const ex = pickExercise(slot, p, equip, used, variant);
    if (!ex) continue;
    used.add(ex.id);
    exercises.push({ ...prescription(ex, p), prio: slot.prio });
  }
  // An Zeitbudget anpassen: optionale Übungen entfernen
  while (estimateMinutes(exercises) > budget && exercises.length > 3) {
    let idx = -1, maxP = 0;
    exercises.forEach((e, i) => { if ((e.prio || 1) >= maxP && !(t.cardioMain && i === 0)) { maxP = e.prio || 1; idx = i; } });
    if (maxP <= 1) {
      // Nur noch wichtige Übungen: Sätze reduzieren
      const reducible = exercises.find((e) => e.sets > 2 && !e.durationS);
      if (!reducible) break;
      reducible.sets -= 1;
      continue;
    }
    exercises.splice(idx, 1);
  }
  // Cardio-Finisher für Fettabbau/Fitness, wenn Zeit bleibt
  const left = budget - estimateMinutes(exercises);
  if (!t.cardioMain && ['abnehmen', 'fitness', 'rekomposition'].includes(p.goal) && left >= 10) {
    const c = cardioBlock(p, equip, Math.min(20, left));
    if (c) exercises.push({ ...c, notes: 'Cardio-Finisher' });
  }
  exercises = exercises.map(({ prio, ...e }) => e);

  const focus = t.focus;
  const warmup = pickWarmup(focus);
  const cooldown = STRETCHES.filter((s) => s.target.some((x) => focus.includes(x))).slice(0, 4);
  if (cooldown.length < 3) cooldown.push(...STRETCHES.filter((s) => !cooldown.includes(s)).slice(0, 3 - cooldown.length));
  return {
    template: templateKey, title: t.title, focus,
    focusNames: focus.map((f) => CAT_NAME[f] || f),
    warmup, exercises, cooldown,
    estMinutes: estimateMinutes(exercises) + Math.round((warmup.reduce((a, w) => a + w.duration, 0) + cooldown.reduce((a, w) => a + w.duration, 0)) / 60),
  };
}

function pickWarmup(focus) {
  const lower = focus.some((f) => LOWER.has(f));
  const ids = lower ? ['wu_hampelmann', 'wu_hueftkreisen', 'wu_kniebeugen', 'wu_ausfallschritt_rot', 'wu_cat_cow']
    : ['wu_hampelmann', 'wu_armkreisen', 'wu_band_pull', 'wu_cat_cow', 'wu_high_knees'];
  if (focus.includes('cardio')) return WARMUPS.filter((w) => ['wu_high_knees', 'wu_hueftkreisen', 'wu_kniebeugen'].includes(w.id));
  return ids.map((id) => WARMUPS.find((w) => w.id === id)).filter(Boolean);
}

export function chooseSplit(p) {
  const n = Math.max(1, Math.min(6, Number(p.days_per_week) || 3));
  if (n === 5 && (p.level || 1) >= 2 && ['muskelaufbau', 'kraft'].includes(p.goal)) return SPLITS['5s'];
  if (n === 4 && (p.level || 1) === 1 && p.goal === 'abnehmen') return { name: 'Ganzkörper + Cardio', days: ['fullA', 'cardio', 'fullB', 'fullC'] };
  return SPLITS[n];
}

export function generatePlan(p, { reason = 'Erstellt auf Basis deines Profils' } = {}) {
  const split = chooseSplit(p);
  const n = split.days.length;
  let trainingDays = Array.isArray(p.training_days) && p.training_days.length === n ? [...p.training_days].sort() : DEFAULT_DAYS[n];
  const seen = {};
  const week = DAY_NAMES.map((dayName, dow) => {
    const idx = trainingDays.indexOf(dow);
    if (idx < 0) return { dow, dayName, type: 'rest', title: 'Ruhetag', focus: [], note: restNote(p) };
    const key = split.days[idx];
    const variant = (seen[key] = (seen[key] ?? -1) + 1);
    const d = buildDay(key, p, variant);
    return { dow, dayName, type: key === 'cardio' ? 'cardio' : 'training', key: `${key}${variant ? '_' + variant : ''}`, ...d };
  });
  return {
    split: split.name, reason, createdAt: new Date().toISOString(),
    params: { goal: p.goal, level: p.level, days: n, minutes: p.session_minutes, location: p.location },
    week,
  };
}

function restNote(p) {
  const notes = ['Aktive Erholung: 20–30 Min. Spaziergang.', 'Regeneration: Ausreichend schlafen (7–9 h) und genug trinken.', 'Lockeres Dehnen oder Mobility 10–15 Min.'];
  if (p.goal === 'abnehmen') notes.unshift('Ziel: 8000+ Schritte – Bewegung im Alltag verbrennt viele Kalorien.');
  return notes[0];
}

/* ---------------- Progression ---------------- */
// history: Array von Einheiten [{date, sets:[{weight, reps, completed, target_reps}]}] neueste zuerst
export function progressionSuggestion(ex, presc, history) {
  const base = { weight: presc.weight, repsTarget: presc.repsMax ? presc.repsMin : null, durationS: presc.durationS, message: null, status: 'new' };
  if (!history.length) {
    base.message = ex.load === 'bw' || !presc.weight ? 'Erste Einheit: Fokus auf saubere Technik.' : 'Startgewicht – passe es an, falls es zu leicht oder zu schwer ist.';
    return base;
  }
  const last = history[0];
  const sets = last.sets.filter((s) => s.reps != null || s.duration_s != null);
  if (!sets.length) return base;
  const lastWeight = Math.max(...sets.map((s) => s.weight || 0)) || presc.weight;
  if (presc.durationS && !presc.repsMax) {
    const allDone = sets.every((s) => (s.duration_s || 0) >= (presc.durationS || 0));
    return { ...base, durationS: allDone && ex.cat !== 'cardio' ? presc.durationS + 10 : presc.durationS, weight: null, status: allDone ? 'progress' : 'hold',
      message: allDone ? 'Stark! Halte diesmal 10 Sekunden länger.' : 'Gleiche Dauer wie beim letzten Mal – du schaffst das.' };
  }
  const min = presc.repsMin, max = presc.repsMax;
  const allTop = sets.length >= presc.sets && sets.every((s) => s.completed && s.reps >= max);
  const failed = sets.filter((s) => s.reps < min).length >= Math.ceil(sets.length / 2);
  const prevFailed = history[1] ? history[1].sets.filter((s) => s.reps < min).length >= Math.ceil(history[1].sets.length / 2) : false;

  if (['bw', 'band'].includes(ex.load) || !lastWeight) {
    const avg = Math.round(sets.reduce((a, s) => a + (s.reps || 0), 0) / sets.length);
    if (allTop) return { ...base, weight: null, repsTarget: max + 2, status: 'progress', message: 'Obere Wiederholungsgrenze erreicht – versuche 2 Wiederholungen mehr oder eine schwerere Variante.', harderVariant: true };
    if (failed && prevFailed) return { ...base, weight: null, repsTarget: min, status: 'struggle', message: 'Zweimal unter dem Ziel – wähle eine leichtere Variante.', suggestAlternative: true };
    return { ...base, weight: null, repsTarget: Math.min(max, avg + 1), status: 'hold', message: `Letztes Mal Ø ${avg} Wdh. – schaffe heute eine mehr.` };
  }

  const inc = incrementFor(ex, lastWeight);
  if (allTop) return { ...base, weight: roundLoad(ex, lastWeight + inc), repsTarget: min, status: 'progress', message: `Alle Sätze geschafft! +${inc} kg 💪` };
  if (failed && prevFailed) {
    return { ...base, weight: roundLoad(ex, lastWeight * 0.9), repsTarget: min, status: 'deload', suggestAlternative: true,
      message: 'Zweimal das Ziel verfehlt – Gewicht um 10 % reduziert. Fokus auf Technik.' };
  }
  if (failed) return { ...base, weight: lastWeight, repsTarget: min, status: 'hold', message: 'Gleiches Gewicht – heute das Wiederholungsziel knacken.' };
  const avg = Math.round(sets.reduce((a, s) => a + (s.reps || 0), 0) / sets.length);
  return { ...base, weight: lastWeight, repsTarget: Math.min(max, avg + 1), status: 'hold', message: `Gleiches Gewicht, Ziel: ${Math.min(max, avg + 1)} Wdh. pro Satz.` };
}

function incrementFor(ex, w) {
  if (ex.load === 'bb') return LOWER.has(ex.cat) || ex.id === 'kreuzheben' ? 5 : 2.5;
  if (ex.load === 'db') return w < 10 ? 1 : 2;
  if (ex.load === 'kb') return 4;
  return LOWER.has(ex.cat) ? 5 : 2.5;
}

export function alternativesFor(exId, p, { easier = false } = {}) {
  const ex = EXERCISE_MAP[exId];
  if (!ex) return [];
  const equip = userEquipment(p);
  const direct = ex.alt.map((id) => EXERCISE_MAP[id]).filter((e) => e && exerciseAllowed(e, p, equip));
  const sameCat = EXERCISES.filter((e) => e.cat === ex.cat && e.id !== ex.id && !direct.includes(e) && exerciseAllowed(e, p, equip) && e.compound === ex.compound);
  let all = [...direct, ...sameCat];
  if (easier) all = all.sort((a, b) => a.level - b.level);
  return all.slice(0, 5);
}

export function replaceExerciseInPlan(plan, oldId, newId, p) {
  const ex = EXERCISE_MAP[newId];
  if (!ex) throw new Error('Übung nicht gefunden');
  let changed = 0;
  for (const day of plan.week) {
    if (!day.exercises) continue;
    day.exercises = day.exercises.map((e) => {
      if (e.exerciseId !== oldId) return e;
      changed++;
      return { ...prescription(ex, p), notes: e.notes };
    });
  }
  return changed;
}

/* ---------------- Wochenplan-Anpassung bei verpassten Einheiten ---------------- */
// today: Date, workouts: [{date:'YYYY-MM-DD', day_key}] dieser Woche
export function weekSchedule(plan, workoutsThisWeek, today = new Date()) {
  const todayDow = (today.getDay() + 6) % 7; // Mo=0
  const monday = new Date(today); monday.setHours(12, 0, 0, 0); monday.setDate(monday.getDate() - todayDow);
  const dateOf = (dow) => { const d = new Date(monday); d.setDate(monday.getDate() + dow); return isoDate(d); };
  const doneKeys = new Set(workoutsThisWeek.map((w) => w.day_key));
  const doneDates = new Set(workoutsThisWeek.map((w) => w.date));
  const days = plan.week.map((d) => ({ ...d, date: dateOf(d.dow), status: d.type === 'rest' ? 'rest' : 'planned', moved: null }));
  for (const d of days) {
    if (d.type === 'rest') continue;
    if (doneKeys.has(d.key)) d.status = 'done';
    else if (d.dow < todayDow) d.status = 'missed';
    else if (d.dow === todayDow) d.status = 'today';
  }
  const adjustments = [];
  const missed = days.filter((d) => d.status === 'missed').sort((a, b) => a.dow - b.dow);
  for (const m of missed) {
    // Freien Ruhetag ab heute suchen, nicht direkt vor einem Tag mit gleichen Muskelgruppen
    const free = days.find((d) => d.dow >= todayDow && d.type === 'rest' && !d.moved && !doneDates.has(d.date)
      && !conflicts(days, d.dow, m.focus));
    if (free && m.type !== 'cardio') {
      free.moved = { fromDow: m.dow, key: m.key, title: m.title };
      m.status = 'moved';
      adjustments.push({ type: 'moved', from: m.dayName, to: free.dayName, title: m.title, toDow: free.dow, key: m.key });
    } else if (m.type === 'cardio') {
      m.status = 'skipped';
      adjustments.push({ type: 'skipped', from: m.dayName, title: m.title, text: 'Cardio-Einheit entfällt – mehr Alltagsbewegung (z. B. Treppe statt Lift) gleicht aus.' });
    } else {
      // Keine freie Lücke: wichtigste Übungen in die nächste Einheit integrieren
      const next = days.find((d) => d.dow >= todayDow && ['planned', 'today'].includes(d.status) && d.type === 'training');
      if (next) {
        const extra = (m.exercises || []).filter((e) => !e.durationS).slice(0, 2).map((e) => ({ ...e, sets: Math.max(2, e.sets - 1), merged: true }));
        next.exercises = [...next.exercises, ...extra.filter((e) => !next.exercises.some((x) => x.exerciseId === e.exerciseId))];
        next.mergedFrom = m.title;
        m.status = 'merged';
        adjustments.push({ type: 'merged', from: m.dayName, to: next.dayName, title: m.title, exercises: extra.map((e) => e.name) });
      } else {
        m.status = 'skipped';
        adjustments.push({ type: 'skipped', from: m.dayName, title: m.title, text: 'Diese Woche ist kein Platz mehr – nächste Woche geht es normal weiter. Keine Sorge, eine verpasste Einheit ändert deinen Fortschritt kaum.' });
      }
    }
  }
  return { monday: dateOf(0), todayDow, days, adjustments };
}

function conflicts(days, dow, focus) {
  const next = days[dow + 1];
  const prev = days[dow - 1];
  const overlap = (d) => d && d.type === 'training' && (d.focus || []).some((f) => focus.includes(f));
  return overlap(next) || overlap(prev);
}

export function isoDate(d) {
  const z = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}

export function e1rm(weight, reps) {
  if (!weight || !reps) return 0;
  return weight * (1 + reps / 30);
}

export { TEMPLATES, SPLITS };
