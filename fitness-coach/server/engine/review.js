// Wochenrückblick: bewertet eine Kalenderwoche (Mo–So) und leitet Empfehlungen für die nächste Woche ab
import { EXERCISE_MAP } from '../data/exercises.js';
import { e1rm, isoDate } from './training.js';

const addDays = (iso, n) => { const d = new Date(iso + 'T12:00:00'); d.setDate(d.getDate() + n); return isoDate(d); };
const round = (v, d = 0) => Math.round(v * 10 ** d) / 10 ** d;

export function weekMonday(date = new Date()) {
  const x = new Date(date); x.setHours(12);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return isoDate(x);
}

/**
 * @param svc   Services (Datenzugriff)
 * @param db    Datenbank (für Satz-Auswertungen)
 * @param monday ISO-Datum des Montags der Woche
 */
export function weeklyReview(svc, db, userId, monday, today = svc.today()) {
  const sunday = addDays(monday, 6);
  const end = sunday < today ? sunday : today; // laufende Woche: nur bis heute
  const complete = sunday < today;
  const daysElapsed = Math.max(1, Math.round((new Date(end + 'T12:00:00') - new Date(monday + 'T12:00:00')) / 864e5) + 1);
  const profile = svc.effectiveProfile(userId) || {};
  const targets = svc.targets(userId) || {};
  const plan = svc.getActivePlan(userId);

  // Training
  const workouts = svc.workoutsBetween(userId, monday, end);
  const plannedWeek = plan ? plan.week.filter((d) => d.type !== 'rest').length : profile.days_per_week || 0;
  const plannedSoFar = plan ? plan.week.filter((d) => d.type !== 'rest' && d.dow < daysElapsed).length : plannedWeek;
  const prev = svc.workoutsBetween(userId, addDays(monday, -7), addDays(monday, -1));
  const volume = workouts.reduce((a, w) => a + (w.volume || 0), 0);
  const prevVolume = prev.reduce((a, w) => a + (w.volume || 0), 0);
  const minutes = workouts.reduce((a, w) => a + (w.duration_min || 0), 0);
  const ratings = workouts.filter((w) => w.rating).map((w) => w.rating);

  // Zusätzliche Aktivitäten und Schritte aus Apple Health / Health Connect
  const extra = db.prepare('SELECT type, duration_min FROM health_activities WHERE user_id = ? AND date >= ? AND date <= ?').all(userId, monday, end);
  const stepRows = db.prepare('SELECT steps FROM health_daily WHERE user_id = ? AND date >= ? AND date <= ? AND steps IS NOT NULL').all(userId, monday, end);
  const avgSteps = stepRows.length ? Math.round(stepRows.reduce((a, r) => a + r.steps, 0) / stepRows.length) : null;

  // Neue Bestleistungen (geschätztes 1RM über allen bisherigen Werten)
  const weekSets = db.prepare('SELECT exercise_id, weight, reps FROM set_logs WHERE user_id = ? AND date >= ? AND date <= ? AND weight > 0 AND reps > 0').all(userId, monday, end);
  const bestWeek = {};
  for (const s of weekSets) bestWeek[s.exercise_id] = Math.max(bestWeek[s.exercise_id] || 0, e1rm(s.weight, s.reps));
  const prs = [];
  for (const [exId, best] of Object.entries(bestWeek)) {
    const before = db.prepare('SELECT MAX(weight * (1 + reps / 30.0)) m FROM set_logs WHERE user_id = ? AND exercise_id = ? AND date < ? AND weight > 0 AND reps > 0').get(userId, exId, monday).m;
    if (before && best > before + 0.01) prs.push({ exerciseId: exId, name: EXERCISE_MAP[exId]?.name || exId, e1rm: round(best, 1), gain: round(best - before, 1) });
  }
  prs.sort((a, b) => b.gain - a.gain);

  // Ernährung
  // Laufende Woche: der heutige Tag ist noch nicht vorbei und verfälscht Durchschnittswerte
  const nutEnd = complete ? sunday : addDays(today, -1);
  const nutDays = complete ? 7 : Math.max(0, daysElapsed - 1);
  const days = nutEnd >= monday ? svc.nutritionByDay(userId, monday, nutEnd) : [];
  const todayNut = complete ? null : svc.nutritionByDay(userId, today, today)[0] || null;
  const logged = days.filter((d) => d.n > 0);
  const avgKcal = logged.length ? logged.reduce((a, d) => a + d.kcal, 0) / logged.length : null;
  const avgProtein = logged.length ? logged.reduce((a, d) => a + d.protein, 0) / logged.length : null;
  const kcalHit = logged.filter((d) => targets.kcal && Math.abs(d.kcal - targets.kcal) <= targets.kcal * 0.1).length;
  const proteinHit = logged.filter((d) => targets.protein && d.protein >= targets.protein * 0.9).length;

  // Körper
  const cks = svc.checkins(userId).filter((c) => c.weight);
  const inWeek = cks.filter((c) => c.date >= monday && c.date <= end);
  const beforeWeek = cks.filter((c) => c.date < monday);
  const weightNow = inWeek.at(-1)?.weight ?? null;
  const weightBefore = beforeWeek.at(-1)?.weight ?? null;
  const weightChange = weightNow != null && weightBefore != null ? round(weightNow - weightBefore, 1) : null;
  const sleepVals = svc.checkins(userId).filter((c) => c.date >= monday && c.date <= end && c.sleep != null).map((c) => c.sleep);

  // Score (0–100): Training 40, Kalorien 25, Eiweiss 25, Check-in 10
  const trainingRatio = plannedSoFar ? Math.min(1, workouts.length / plannedSoFar) : (workouts.length ? 1 : 0);
  const logRatio = nutDays ? logged.length / nutDays : 1;
  const kcalRatio = logged.length ? kcalHit / logged.length : 0;
  const proteinRatio = logged.length ? proteinHit / logged.length : 0;
  const score = nutDays
    ? Math.round(40 * trainingRatio + 25 * kcalRatio * Math.min(1, logRatio * 1.4) + 25 * proteinRatio * Math.min(1, logRatio * 1.4) + (inWeek.length ? 10 : 0))
    : Math.round((40 * trainingRatio + (inWeek.length ? 10 : 0)) * 2);

  // Erkenntnisse & Empfehlungen
  const good = [], improve = [], next = [];
  if (workouts.length >= plannedSoFar && plannedSoFar > 0) good.push(plannedSoFar === 1 ? 'Geplantes Training absolviert – top!' : `Alle ${plannedSoFar} geplanten Trainings absolviert – top!`);
  else if (workouts.length) improve.push(`${workouts.length} von ${plannedSoFar} geplanten Trainings absolviert.`);
  else if (plannedSoFar) improve.push(complete ? 'Kein Training absolviert.' : 'Diese Woche noch kein Training absolviert.');
  if (prs.length) good.push(`${prs.length} neue Bestleistung${prs.length > 1 ? 'en' : ''}: ${prs.slice(0, 3).map((p) => `${p.name} (+${p.gain} kg)`).join(', ')}.`);
  if (prevVolume && volume > prevVolume * 1.05) good.push(`Trainingsvolumen um ${Math.round((volume / prevVolume - 1) * 100)} % gesteigert.`);
  if (extra.length) good.push(`Dazu ${extra.length} weitere Aktivität${extra.length > 1 ? 'en' : ''} (${extra.reduce((a, x) => a + (x.duration_min || 0), 0)} Min.) aus Apple Health / Health Connect.`);
  if (avgSteps != null && avgSteps >= 8000) good.push(`Im Schnitt ${avgSteps.toLocaleString('de-CH')} Schritte pro Tag.`);
  else if (avgSteps != null && avgSteps < 5000) improve.push(`Nur Ø ${avgSteps.toLocaleString('de-CH')} Schritte pro Tag.`);
  const tage = (k) => `${k} Tag${k === 1 ? '' : 'en'}`;
  if (nutDays && logged.length >= Math.min(5, nutDays)) good.push(`Ernährung an ${tage(logged.length)} erfasst – so lässt sich alles exakt steuern.`);
  else if (nutDays && logged.length < Math.ceil(nutDays / 2)) improve.push(`Ernährung nur an ${logged.length} von ${nutDays} Tagen erfasst.`);
  if (avgKcal != null && targets.kcal) {
    const diff = avgKcal - targets.kcal;
    if (Math.abs(diff) <= targets.kcal * 0.08) good.push(`Kalorien im Schnitt genau im Ziel (Ø ${Math.round(avgKcal)} kcal).`);
    else improve.push(`Kalorien im Schnitt ${diff > 0 ? 'über' : 'unter'} dem Ziel (Ø ${Math.round(avgKcal)} statt ${targets.kcal} kcal).`);
  }
  if (avgProtein != null && targets.protein) {
    if (avgProtein >= targets.protein * 0.9) good.push(`Eiweissziel erreicht (Ø ${Math.round(avgProtein)} g).`);
    else improve.push(`Eiweiss zu niedrig (Ø ${Math.round(avgProtein)} von ${targets.protein} g).`);
  }
  if (weightChange != null) {
    const goal = profile.goal;
    const okDir = (goal === 'abnehmen' && weightChange < 0) || ((goal === 'muskelaufbau' || goal === 'kraft') && weightChange >= 0 && weightChange <= 0.5) || (!['abnehmen', 'muskelaufbau', 'kraft'].includes(goal) && Math.abs(weightChange) <= 0.5);
    (okDir ? good : improve).push(`Gewicht ${weightChange > 0 ? '+' : ''}${weightChange} kg gegenüber der Vorwoche.`);
  }

  // Konkrete Vorhaben für nächste Woche (max. 3, priorisiert)
  if (plannedSoFar && workouts.length < plannedSoFar) next.push(`Trainingstermine fix im Kalender blocken – Ziel: ${plannedWeek} Einheiten. Kürzere Einheiten sind besser als keine.`);
  if (avgProtein != null && targets.protein && avgProtein < targets.protein * 0.9) next.push(`Zu jeder Mahlzeit eine Eiweissquelle (Magerquark, Skyr, Eier, Poulet, Linsen) – es fehlen Ø ${Math.round(targets.protein - avgProtein)} g pro Tag.`);
  if (nutDays && logged.length < Math.ceil(nutDays / 2)) next.push('Mahlzeiten täglich eintragen – „Zuletzt gegessen“ und „Gegessen“ im Ernährungsplan machen es in Sekunden.');
  if (avgKcal != null && targets.kcal && avgKcal > targets.kcal * 1.08) next.push('Abends die Portion Kohlenhydrate verkleinern und mehr Gemüse essen.');
  if (avgKcal != null && targets.kcal && avgKcal < targets.kcal * 0.85) next.push('Du isst deutlich zu wenig – das bremst Regeneration und Muskelaufbau. Snacks einplanen.');
  if (!inWeek.length) next.push('Einmal pro Woche Gewicht und Taille eintragen, damit ich deinen Plan exakt anpassen kann.');
  if (sleepVals.length && sleepVals.reduce((a, b) => a + b, 0) / sleepVals.length < 6.5) next.push('Mehr Schlaf (7–9 h) – dort passiert Muskelaufbau und Fettverbrennung.');
  if (avgSteps != null && avgSteps < 5000) next.push('Täglich 20–30 Minuten zügig spazieren – mehr Alltagsbewegung verbrennt viele Kalorien, ohne die Erholung zu stören.');
  if (!next.length) next.push(prs.length ? 'Weiter so! Halte die Progression: saubere Technik vor mehr Gewicht.' : 'Versuche bei einer Übung pro Training eine Wiederholung mehr als letzte Woche.');

  const headline = !complete
    ? (score >= 65 ? 'Du bist voll auf Kurs 💪' : score >= 40 ? 'Guter Zwischenstand – dranbleiben' : 'Die Woche ist noch nicht vorbei 🚀')
    : score >= 85 ? 'Hervorragende Woche! 🏆' : score >= 65 ? 'Starke Woche 💪' : score >= 40 ? 'Solide Basis – da geht noch mehr' : 'Neue Woche, neue Chance 🚀';

  return {
    monday, sunday, complete, daysElapsed, score, headline,
    training: { done: workouts.length, planned: plannedWeek, plannedSoFar, minutes, volume: Math.round(volume), prevVolume: Math.round(prevVolume), avgRating: ratings.length ? round(ratings.reduce((a, b) => a + b, 0) / ratings.length, 1) : null, workouts },
    nutrition: { evaluatedDays: nutDays, today: todayNut, loggedDays: logged.length, avgKcal: avgKcal != null ? Math.round(avgKcal) : null, avgProtein: avgProtein != null ? Math.round(avgProtein) : null, kcalHit, proteinHit, targetKcal: targets.kcal, targetProtein: targets.protein, days },
    activity: { avgSteps, extra: extra.length, extraMinutes: extra.reduce((a, x) => a + (x.duration_min || 0), 0) },
    body: { weightNow, weightBefore, weightChange, checkins: inWeek.length },
    prs: prs.slice(0, 5),
    good, improve, next: next.slice(0, 3),
  };
}
