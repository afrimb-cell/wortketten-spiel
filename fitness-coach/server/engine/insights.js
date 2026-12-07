// KI-Analyse-Engine: wertet Fortschritt, Training und Ernährung aus und passt Pläne automatisch an.
import { calcTargets, proteinSuggestions, generateMealPlan } from './nutrition.js';
import { weekSchedule, alternativesFor, isoDate, e1rm } from './training.js';
import { EXERCISE_MAP } from '../data/exercises.js';

const daysAgo = (n, from = new Date()) => { const d = new Date(from); d.setDate(d.getDate() - n); return isoDate(d); };
const weekKey = (d = new Date()) => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return isoDate(x); };

function slopePerWeek(points) {
  // points: [{t: days, v}]
  const n = points.length;
  if (n < 2) return 0;
  const mt = points.reduce((a, p) => a + p.t, 0) / n;
  const mv = points.reduce((a, p) => a + p.v, 0) / n;
  let num = 0, den = 0;
  for (const p of points) { num += (p.t - mt) * (p.v - mv); den += (p.t - mt) ** 2; }
  return den ? (num / den) * 7 : 0;
}

export function analyze(svc, userId, now = new Date()) {
  const profile = svc.getProfile(userId);
  if (!profile) return [];
  const created = [];
  const add = (ins) => { svc.upsertInsight(userId, ins); created.push(ins); };
  const today = isoDate(now);
  const eff = svc.effectiveProfile(userId);

  /* 1) Gewicht verändert -> Kalorienbedarf neu berechnen */
  const calcWeight = profile.calc_weight ?? profile.weight;
  if (eff.weight && Math.abs(eff.weight - calcWeight) >= 1.5) {
    const before = calcTargets({ ...eff, weight: calcWeight });
    const after = calcTargets(eff);
    profile.calc_weight = eff.weight;
    svc.saveProfile(userId, profile);
    svc.saveMealPlan(userId, generateMealPlan(eff, after, now.getTime()));
    add({ type: 'nutrition', key: `recalc_${today}`, severity: 'success', title: 'Kalorienbedarf neu berechnet',
      message: `Dein Gewicht hat sich von ${calcWeight} kg auf ${eff.weight} kg verändert. Neues Tagesziel: ${after.kcal} kcal (vorher ${before.kcal} kcal), ${after.protein} g Eiweiss. Dein Ernährungsplan wurde angepasst.`,
      action: 'open_nutrition', data: { before: before.kcal, after: after.kcal } });
  }

  /* 2) Gewichtstrend vs. Ziel (Plateau / zu schnell) */
  const recent = svc.checkins(userId).filter((c) => c.weight && c.date >= daysAgo(28, now));
  if (recent.length >= 3) {
    const t0 = new Date(recent[0].date).getTime();
    const span = (new Date(recent.at(-1).date).getTime() - t0) / 864e5;
    const lastAdj = profile.last_kcal_adjust ? (now - new Date(profile.last_kcal_adjust)) / 864e5 : 999;
    if (span >= 14 && lastAdj >= 14) {
      const rate = slopePerWeek(recent.map((c) => ({ t: (new Date(c.date).getTime() - t0) / 864e5, v: c.weight })));
      const pct = (rate / eff.weight) * 100;
      let adj = 0, title, msg;
      if (profile.goal === 'abnehmen' || profile.goal === 'rekomposition') {
        if (pct > -0.2) { adj = -150; title = 'Gewichts-Plateau erkannt'; msg = `Dein Gewicht stagniert seit ${Math.round(span)} Tagen (${rate.toFixed(2)} kg/Woche). Ich reduziere dein Kalorienziel um 150 kcal und empfehle 2000 zusätzliche Schritte pro Tag.`; }
        else if (pct < -1.0) { adj = 150; title = 'Du nimmst sehr schnell ab'; msg = `Mit ${rate.toFixed(2)} kg/Woche verlierst du schneller als empfohlen (max. ~1 %/Woche). Um Muskeln zu schützen, erhöhe ich dein Kalorienziel um 150 kcal.`; }
      } else if (profile.goal === 'muskelaufbau' || profile.goal === 'kraft') {
        if (pct < 0.05) { adj = 150; title = 'Kein Gewichtszuwachs'; msg = `Für Muskelaufbau solltest du langsam zunehmen (0.25–0.5 %/Woche). Aktuell: ${rate.toFixed(2)} kg/Woche. Kalorienziel +150 kcal.`; }
        else if (pct > 0.6) { adj = -100; title = 'Zunahme etwas zu schnell'; msg = `Du nimmst ${rate.toFixed(2)} kg/Woche zu – das ist mehr als nötig und führt zu Fettaufbau. Kalorienziel −100 kcal.`; }
      }
      if (adj) {
        profile.kcal_adjust = (Number(profile.kcal_adjust) || 0) + adj;
        profile.last_kcal_adjust = now.toISOString();
        svc.saveProfile(userId, profile);
        const effNew = svc.effectiveProfile(userId);
        svc.saveMealPlan(userId, generateMealPlan(effNew, calcTargets(effNew), now.getTime()));
        add({ type: 'nutrition', key: `trend_${weekKey(now)}`, severity: 'warning', title, message: msg, action: 'open_nutrition', data: { rate, adj } });
      }
    }
  }

  /* 3) Zu wenig Eiweiss (letzte 3 Tage mit Einträgen) */
  const t = calcTargets(eff);
  const days = svc.nutritionByDay(userId, daysAgo(4, now), daysAgo(1, now)).filter((d) => d.n >= 2);
  if (days.length >= 2) {
    const avgP = days.reduce((a, d) => a + d.protein, 0) / days.length;
    if (avgP < t.protein * 0.8) {
      const sugg = proteinSuggestions(eff, 5);
      add({ type: 'nutrition', key: `protein_${weekKey(now)}`, severity: 'warning', title: 'Zu wenig Eiweiss',
        message: `Du hast in den letzten Tagen durchschnittlich ${Math.round(avgP)} g Eiweiss gegessen – Ziel sind ${t.protein} g. Eiweissreiche Optionen: ${sugg.map((s) => `${s.name} (${s.protein} g/100 g)`).join(', ')}.`,
        action: 'open_tracker', data: { avg: Math.round(avgP), target: t.protein, suggestions: sugg } });
    }
  }

  /* 4) Übung nicht geschafft -> Alternative vorschlagen */
  const plan = svc.getActivePlan(userId);
  if (plan) {
    const planEx = new Set(plan.week.flatMap((d) => (d.exercises || []).map((e) => e.exerciseId)));
    for (const exId of planEx) {
      const ex = EXERCISE_MAP[exId];
      if (!ex || ex.load === 'time') continue;
      const presc = plan.week.flatMap((d) => d.exercises || []).find((e) => e.exerciseId === exId);
      const hist = svc.exerciseHistory(userId, exId, 4);
      if (hist.length >= 2 && presc?.repsMin) {
        const failed = (h) => h.sets.filter((x) => (x.reps ?? 0) < presc.repsMin).length >= Math.ceil(h.sets.length / 2);
        if (failed(hist[0]) && failed(hist[1])) {
          const alt = alternativesFor(exId, eff, { easier: true }).filter((a) => a.level <= ex.level)[0];
          if (alt) {
            add({ type: 'training', key: `alt_${exId}_${hist[0].date}`, severity: 'warning', title: `${ex.name}: Alternative empfohlen`,
              message: `Du hast bei „${ex.name}“ zweimal in Folge das Wiederholungsziel (${presc.repsMin}) nicht erreicht. Ich empfehle vorübergehend „${alt.name}“, um die gleiche Muskulatur gezielt zu stärken.`,
              action: 'swap_exercise', data: { from: exId, to: alt.id, fromName: ex.name, toName: alt.name } });
          }
        }
      }
      /* 5) Stagnation: kein Fortschritt im geschätzten 1RM über 4 Einheiten / >= 3 Wochen */
      if (ex.compound && hist.length >= 4) {
        const best = (h) => Math.max(...h.sets.map((x) => e1rm(x.weight, x.reps)));
        const newest = best(hist[0]);
        const oldest = best(hist[3]);
        const span = (new Date(hist[0].date) - new Date(hist[3].date)) / 864e5;
        if (span >= 21 && oldest > 0 && newest <= oldest * 1.01) {
          add({ type: 'training', key: `stagnation_${exId}_${weekKey(now)}`, severity: 'warning', title: `Stagnation bei ${ex.name}`,
            message: `Seit ${Math.round(span / 7)} Wochen kein Kraftzuwachs bei „${ex.name}“. Empfehlung: 1 Deload-Woche (−40 % Volumen), mehr Schlaf/Eiweiss prüfen und danach Übungsvariation. Du kannst den Plan mit neuen Reizen neu erstellen lassen.`,
            action: 'regenerate_plan', data: { exerciseId: exId } });
        }
      }
    }

    /* 6) Verpasste Einheiten -> Wochenplan anpassen */
    const sched = weekSchedule(plan, svc.workoutsBetween(userId, weekKey(now), today), now);
    for (const a of sched.adjustments) {
      const msg = a.type === 'moved' ? `„${a.title}“ vom ${a.from} wurde auf ${a.to} verschoben, damit deine Woche vollständig bleibt.`
        : a.type === 'merged' ? `„${a.title}“ vom ${a.from} wurde verpasst. Die wichtigsten Übungen (${a.exercises.join(', ')}) sind jetzt Teil deines Trainings am ${a.to}.`
          : `„${a.title}“ vom ${a.from}: ${a.text}`;
      add({ type: 'training', key: `missed_${sched.monday}_${a.title}_${a.from}`, severity: 'info', title: 'Wochenplan angepasst', message: msg, action: 'open_training' });
    }
  }

  /* 7) Regeneration */
  const last7 = svc.workoutsBetween(userId, daysAgo(6, now), today);
  const uniqueDays = new Set(last7.map((w) => w.date)).size;
  const lastCheck = svc.checkins(userId).at(-1);
  if (uniqueDays >= 6) {
    add({ type: 'recovery', key: `recovery_${weekKey(now)}`, severity: 'warning', title: 'Zeit für Regeneration',
      message: `Du hast an ${uniqueDays} der letzten 7 Tage trainiert. Muskeln wachsen in der Erholung – plane mindestens einen kompletten Ruhetag ein.` });
  }
  const lowRatings = last7.filter((w) => w.rating && w.rating <= 2).length;
  if (lowRatings >= 2 || (lastCheck?.sleep && lastCheck.sleep < 6 && lastCheck.date >= daysAgo(7, now))) {
    add({ type: 'recovery', key: `fatigue_${weekKey(now)}`, severity: 'warning', title: 'Anzeichen von Ermüdung',
      message: 'Deine letzten Einheiten fühlten sich schwer an bzw. du schläfst wenig. Reduziere diese Woche die Sätze um ca. 30 % und achte auf 7–9 Stunden Schlaf.' });
  }

  /* 8) Erreichte Ziele */
  const totalWorkouts = svc.db.prepare('SELECT COUNT(*) n FROM workouts WHERE user_id = ? AND finished_at IS NOT NULL').get(userId).n;
  const milestones = [[1, 'first_workout', 'Erstes Training abgeschlossen'], [10, 'workouts_10', '10 Trainings absolviert'], [25, 'workouts_25', '25 Trainings absolviert'], [50, 'workouts_50', '50 Trainings absolviert'], [100, 'workouts_100', '100 Trainings absolviert']];
  for (const [n, key, title] of milestones) {
    if (totalWorkouts >= n && svc.addGoal(userId, key, title)) {
      add({ type: 'goal', key: `goal_${key}`, severity: 'success', title: '🏆 Ziel erreicht', message: `${title}! Weiter so.` });
    }
  }
  const start = profile.weight, target = Number(profile.target_weight);
  if (target && eff.weight) {
    const reached = start > target ? eff.weight <= target : start < target ? eff.weight >= target : false;
    if (reached && svc.addGoal(userId, 'target_weight', `Wunschgewicht ${target} kg erreicht`)) {
      add({ type: 'goal', key: 'goal_target_weight', severity: 'success', title: '🎉 Wunschgewicht erreicht!',
        message: `Du hast dein Wunschgewicht von ${target} kg erreicht. Lege im Profil ein neues Ziel fest – z. B. Gewicht halten und Kraft aufbauen.` });
    }
    const half = start + (target - start) / 2;
    const halfReached = start > target ? eff.weight <= half : eff.weight >= half;
    if (start !== target && halfReached && svc.addGoal(userId, 'half_weight', 'Halbe Strecke zum Wunschgewicht')) {
      add({ type: 'goal', key: 'goal_half_weight', severity: 'success', title: '🏅 Halbzeit!', message: 'Du hast die Hälfte des Weges zu deinem Wunschgewicht geschafft.' });
    }
  }
  return created;
}
