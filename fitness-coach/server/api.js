// REST-API
import express from 'express';
import { authMiddleware, createSession, destroySession, hashPassword, verifyPassword, loginRateLimit, validEmail, tokenHash } from './auth.js';
import { createServices } from './services.js';
import { parse, tx } from './db.js';
import { EXERCISES, EXERCISE_MAP, CATEGORIES, EQUIPMENT, LEVEL_NAMES, WARMUPS, STRETCHES } from './data/exercises.js';
import { FOODS, FOOD_MAP, ALLERGENS, GROUP_NAMES } from './data/foods.js';
import { RECIPES, RECIPE_MAP, MEAL_NAMES } from './data/recipes.js';
import { calcTargets, generateMealPlan, swapIngredient, swapRecipe, shoppingList, substituteCandidates, foodAllowed, availableRecipes, nutrientsFor, GOALS, proteinSuggestions } from './engine/nutrition.js';
import { generatePlan, weekSchedule, progressionSuggestion, alternativesFor, replaceExerciseInPlan, isoDate, exerciseAllowed, e1rm, DAY_NAMES } from './engine/training.js';
import { analyze } from './engine/insights.js';
import { weeklyReview, weekMonday } from './engine/review.js';
import { buildCalendar, sanitizeReminders } from './engine/calendar.js';
import { createVideoStore, normalizeVideoUrl, adminVideos } from './videos.js';
import crypto from 'node:crypto';
import { createMailer } from './mailer.js';
import { createReports } from './reports.js';
import { createHealthStore } from './health.js';
import { coachReply, buildContext, aiAvailable, dailyTip } from './engine/coach.js';
import { lookupBarcode, searchOnline } from './openfoodfacts.js';

const INJURIES = [
  { id: 'schulter', name: 'Schulter' }, { id: 'knie', name: 'Knie' }, { id: 'ruecken', name: 'Rücken' },
  { id: 'handgelenk', name: 'Handgelenk' }, { id: 'ellbogen', name: 'Ellbogen' }, { id: 'nacken', name: 'Nacken' },
];
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
// Client-ID für idempotente Offline-Synchronisation (gleiche Anfrage mehrfach gesendet → nur einmal gespeichert)
const cid = (b) => (/^[\w-]{8,64}$/.test(b?.client_id || '') ? b.client_id : null);
const seen = (db, table, userId, clientId) => (clientId ? db.prepare(`SELECT id FROM ${table} WHERE user_id = ? AND client_id = ?`).get(userId, clientId) : null);
const num = (v, min, max) => { const n = Number(v); return Number.isFinite(n) && n >= min && n <= max ? n : null; };
const arr = (v, allowed) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string' && (!allowed || allowed.includes(x))).slice(0, 30) : []);
const str = (v, max = 200) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const weekStart = (d = new Date()) => { const x = new Date(d); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return isoDate(x); };
const daysAgo = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return isoDate(d); };

class HttpError extends Error { constructor(status, msg) { super(msg); this.status = status; } }
const bad = (msg) => new HttpError(400, msg);

export function validateProfile(b) {
  const errors = [];
  const p = {
    name: str(b.name, 60),
    age: num(b.age, 14, 100), sex: ['m', 'w', 'd'].includes(b.sex) ? b.sex : null,
    height: num(b.height, 120, 230), weight: num(b.weight, 30, 300),
    target_weight: b.target_weight === '' || b.target_weight == null ? null : num(b.target_weight, 30, 300),
    bodyFat: b.bodyFat === '' || b.bodyFat == null ? null : num(b.bodyFat, 3, 60),
    goal: Object.keys(GOALS).includes(b.goal) ? b.goal : null,
    level: [1, 2, 3].includes(Number(b.level)) ? Number(b.level) : null,
    job: str(b.job, 80),
    job_activity: ['sitzend', 'gemischt', 'stehend', 'koerperlich', 'schwer'].includes(b.job_activity) ? b.job_activity : 'gemischt',
    daily_steps: b.daily_steps ? num(b.daily_steps, 0, 50000) : null,
    days_per_week: num(b.days_per_week, 1, 6),
    session_minutes: num(b.session_minutes, 20, 120),
    training_days: Array.isArray(b.training_days) ? [...new Set(b.training_days.map(Number).filter((d) => d >= 0 && d <= 6))].sort() : null,
    location: ['gym', 'home'].includes(b.location) ? b.location : null,
    equipment: arr(b.equipment, EQUIPMENT.map((e) => e.id)),
    injuries: arr(b.injuries, INJURIES.map((i) => i.id)),
    injury_notes: str(b.injury_notes, 300),
    diet: ['normal', 'vegetarisch', 'vegan', 'pescetarisch'].includes(b.diet) ? b.diet : 'normal',
    allergies: arr(b.allergies, ALLERGENS.map((a) => a.id)),
    dislikes: arr(b.dislikes).map((x) => x.slice(0, 40)),
  };
  for (const k of ['age', 'sex', 'height', 'weight', 'goal', 'level', 'days_per_week', 'session_minutes', 'location']) {
    if (p[k] == null) errors.push(k);
  }
  if (p.training_days && p.training_days.length !== p.days_per_week) p.training_days = null;
  return { profile: p, errors };
}

const TRAINING_KEYS = ['goal', 'level', 'days_per_week', 'session_minutes', 'training_days', 'location', 'equipment', 'injuries', 'sex'];
const NUTRITION_KEYS = ['goal', 'diet', 'allergies', 'dislikes', 'weight', 'height', 'age', 'sex', 'bodyFat', 'job_activity', 'daily_steps', 'days_per_week', 'session_minutes'];

export function createApi(db, { mailer = createMailer(), appUrl } = {}) {
  const r = express.Router();
  const svc = createServices(db);
  const reports = createReports(db, svc, mailer, appUrl !== undefined ? { appUrl } : {});
  r.reports = reports;
  const videos = createVideoStore(db);
  const health = createHealthStore(db);
  const auth = authMiddleware(db);
  const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

  /* ---------------- Auth ---------------- */
  r.post('/auth/register', loginRateLimit, wrap((req, res) => {
    const email = str(req.body.email, 200).toLowerCase();
    const name = str(req.body.name, 60);
    const password = String(req.body.password || '');
    if (!validEmail(email)) throw bad('Bitte gültige E-Mail-Adresse eingeben.');
    if (password.length < 8) throw bad('Das Passwort muss mindestens 8 Zeichen lang sein.');
    if (!name) throw bad('Bitte gib deinen Namen ein.');
    if (db.prepare('SELECT 1 FROM users WHERE email = ?').get(email)) throw new HttpError(409, 'Diese E-Mail ist bereits registriert.');
    const info = db.prepare('INSERT INTO users (email, name, password_hash) VALUES (?, ?, ?)').run(email, name, hashPassword(password));
    const userId = Number(info.lastInsertRowid);
    const s = createSession(db, userId, str(req.headers['user-agent'], 200));
    res.status(201).json({ token: s.token, user: { id: userId, email, name }, hasProfile: false });
  }));

  r.post('/auth/login', loginRateLimit, wrap((req, res) => {
    const email = str(req.body.email, 200).toLowerCase();
    const u = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    if (!u || !verifyPassword(String(req.body.password || ''), u.password_hash)) throw new HttpError(401, 'E-Mail oder Passwort ist falsch.');
    const s = createSession(db, u.id, str(req.headers['user-agent'], 200));
    res.json({ token: s.token, user: { id: u.id, email: u.email, name: u.name }, hasProfile: !!svc.getProfile(u.id) });
  }));

  r.get('/meta', (req, res) => {
    res.json({
      categories: CATEGORIES, equipment: EQUIPMENT, allergens: ALLERGENS, injuries: INJURIES, goals: GOALS,
      levels: LEVEL_NAMES, meals: MEAL_NAMES, groups: GROUP_NAMES, dayNames: DAY_NAMES, ai: aiAvailable(),
    });
  });

  // Kalender-Abo (öffentlich über geheimen, widerrufbaren Link – Kalender-Apps können keine Header senden)
  const baseUrl = (req) => `${req.protocol}://${req.get('host')}`;
  const getSettings = (userId) => parse(db.prepare('SELECT data FROM user_settings WHERE user_id = ?').get(userId)?.data, {});
  r.get('/calendar/:file', (req, res) => {
    const m = /^([A-Za-z0-9_-]{20,64})\.ics$/.exec(req.params.file);
    const row = m && db.prepare('SELECT user_id FROM calendar_tokens WHERE token = ?').get(m[1]);
    if (!row) return res.status(404).json({ error: 'Kalender nicht gefunden' });
    const ics = buildCalendar(svc.getActivePlan(row.user_id), getSettings(row.user_id).reminders, { userId: row.user_id, baseUrl: baseUrl(req) });
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Content-Disposition', 'inline; filename="fitness-coach.ics"');
    res.send(ics);
  });

  // Wochenbericht abbestellen (Link in der E-Mail). GET zeigt nur eine Bestätigung, damit Mail-Scanner nichts auslösen.
  const unsubPage = (msg, form) => `<!DOCTYPE html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Wochenbericht</title></head>
<body style="margin:0;background:#0b0c0d;color:#f1f3f4;font-family:-apple-system,Segoe UI,Roboto,sans-serif;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:20px">
<div style="max-width:420px;background:#17191c;border:1px solid #2a2e33;border-radius:16px;padding:24px;text-align:center"><h1 style="font-size:20px;margin:0 0 10px">Wochenbericht per E-Mail</h1><p style="color:#a3a9b0">${msg}</p>
${form ? '<form method="post"><button style="background:#22c55e;color:#06210f;border:0;border-radius:12px;padding:12px 22px;font-weight:700;font-size:16px;cursor:pointer">Abbestellen</button></form>' : '<a href="/" style="color:#22c55e">Zur App</a>'}</div></body></html>`;
  const unsubToken = (req) => (/^[A-Za-z0-9_-]{20,64}$/.test(req.params.token) ? req.params.token : null);
  r.get('/report/unsubscribe/:token', (req, res) => {
    const ok = unsubToken(req) && db.prepare('SELECT 1 FROM report_tokens WHERE token = ?').get(req.params.token);
    res.status(ok ? 200 : 404).type('html').send(ok ? unsubPage('Möchtest du den wöchentlichen Bericht nicht mehr erhalten?', true) : unsubPage('Dieser Link ist ungültig.'));
  });
  r.post('/report/unsubscribe/:token', (req, res) => {
    const ok = unsubToken(req) && reports.unsubscribe(req.params.token);
    res.status(ok ? 200 : 404).type('html').send(unsubPage(ok ? 'Erledigt – du erhältst keine Wochenberichte mehr. Im Profil kannst du ihn jederzeit wieder aktivieren.' : 'Dieser Link ist ungültig.'));
  });

  r.use(auth);

  r.post('/auth/logout', (req, res) => { destroySession(db, req.token); res.json({ ok: true }); });
  r.get('/me', (req, res) => res.json({ user: req.user, hasProfile: !!svc.getProfile(req.user.id), ai: aiAvailable() }));
  r.post('/auth/password', wrap((req, res) => {
    const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    if (!verifyPassword(String(req.body.current || ''), u.password_hash)) throw bad('Aktuelles Passwort ist falsch.');
    if (String(req.body.next || '').length < 8) throw bad('Neues Passwort: mindestens 8 Zeichen.');
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(String(req.body.next)), u.id);
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?').run(u.id, tokenHash(req.token));
    res.json({ ok: true });
  }));

  /* ---------------- Profil ---------------- */
  r.get('/profile', (req, res) => {
    const p = svc.getProfile(req.user.id);
    res.json({ profile: p, effective: p ? svc.effectiveProfile(req.user.id) : null, targets: p ? svc.targets(req.user.id) : null });
  });

  r.put('/profile', wrap((req, res) => {
    const { profile, errors } = validateProfile(req.body || {});
    if (errors.length) throw bad(`Bitte fülle alle Pflichtfelder aus (${errors.join(', ')}).`);
    const userId = req.user.id;
    const old = svc.getProfile(userId);
    const merged = { ...profile, name: profile.name || req.user.name, calc_weight: old?.calc_weight ?? profile.weight, kcal_adjust: old?.kcal_adjust ?? 0, last_kcal_adjust: old?.last_kcal_adjust ?? null };
    if (old && old.weight !== profile.weight) merged.calc_weight = profile.weight;
    if (old && old.goal !== profile.goal) { merged.kcal_adjust = 0; }
    svc.saveProfile(userId, merged);
    const changed = (keys) => !old || keys.some((k) => JSON.stringify(old[k]) !== JSON.stringify(merged[k]));
    let planUpdated = false, mealUpdated = false;
    if (changed(TRAINING_KEYS) || !svc.getActivePlan(userId)) {
      svc.regeneratePlan(userId, old ? 'Profil geändert – Plan angepasst' : 'Erstellt auf Basis deines Fragebogens');
      planUpdated = true;
    }
    if (changed(NUTRITION_KEYS) || !svc.getMealPlan(userId)) { svc.regenerateMealPlan(userId); mealUpdated = true; }
    if (!old) {
      db.prepare('INSERT INTO checkins (user_id, date, weight, body_fat, source) VALUES (?, ?, ?, ?, ?)').run(userId, svc.today(), merged.weight, merged.bodyFat, 'onboarding');
    }
    if (merged.name && merged.name !== req.user.name) db.prepare('UPDATE users SET name = ? WHERE id = ?').run(merged.name, userId);
    res.json({ profile: merged, targets: svc.targets(userId), planUpdated, mealUpdated });
  }));

  /* ---------------- Dashboard ---------------- */
  r.get('/dashboard', wrap((req, res) => {
    const userId = req.user.id;
    const profile = svc.getProfile(userId);
    if (!profile) throw new HttpError(404, 'Kein Profil');
    analyze(svc, userId);
    const today = svc.today();
    const plan = svc.getActivePlan(userId);
    const sched = plan ? weekSchedule(plan, svc.workoutsBetween(userId, weekStart(), today)) : null;
    const todayDay = sched?.days[sched.todayDow];
    const targets = svc.targets(userId);
    const nut = svc.dayNutrition(userId, today);
    const water = svc.water(userId, today);
    const checkins = svc.checkins(userId);
    const weights = checkins.filter((c) => c.weight).map((c) => ({ date: c.date, weight: c.weight }));
    const workouts30 = svc.workoutsBetween(userId, daysAgo(29), today);
    const streak = weekStreak(svc, userId);
    const todayWorkout = todayDay?.moved || (todayDay && todayDay.type !== 'rest' ? { title: todayDay.title } : null);
    const lastCheckin = checkins.at(-1);
    // Anfang der Woche: Rückblick auf die Vorwoche anbieten (falls dort etwas passiert ist)
    let lastWeek = null;
    if ([1, 2, 3].includes(new Date(today + 'T12:00:00').getDay())) {
      const rv = weeklyReview(svc, db, userId, weekMonday(new Date(daysAgo(7) + 'T12:00:00')));
      if (rv.training.done || rv.nutrition.loggedDays) lastWeek = { monday: rv.monday, score: rv.score, headline: rv.headline };
    }
    // Werte aus Apple Health / Health Connect (Schlaf zählt zum Tag des Aufwachens)
    const healthInfo = health.hasData(userId) ? { today: health.daily(userId, today, today)[0] || null, activities: health.activities(userId, today, today) } : null;
    res.json({ lastWeek, health: healthInfo,
      user: req.user, profile, targets,
      today: { date: today, nutrition: nut, water, day: todayDay, workoutDone: todayDay?.status === 'done' },
      week: sched ? sched.days.map((d) => ({ dow: d.dow, dayName: d.dayName, type: d.type, title: d.moved ? d.moved.title : d.title, status: d.moved ? 'moved-here' : d.status, date: d.date })) : [],
      weights: weights.slice(-30), currentWeight: svc.currentWeight(userId, profile), startWeight: profile.weight,
      stats: { workouts30: workouts30.length, minutes30: Math.round(workouts30.reduce((a, w) => a + (w.duration_min || 0), 0)), volume30: Math.round(workouts30.reduce((a, w) => a + (w.volume || 0), 0)), streak },
      insights: svc.insights(userId).slice(0, 5),
      tip: dailyTip(profile, { workoutToday: todayWorkout?.title, proteinLeft: targets.protein - nut.protein }),
      checkinDue: !lastCheckin || (Date.now() - new Date(lastCheckin.date).getTime()) / 864e5 >= 7,
    });
  }));

  /* ---------------- Übungen ---------------- */
  r.get('/exercises', (req, res) => {
    const p = svc.effectiveProfile(req.user.id);
    const q = str(req.query.q).toLowerCase();
    let list = EXERCISES;
    if (req.query.cat) list = list.filter((e) => e.cat === req.query.cat);
    if (q) list = list.filter((e) => (e.name + ' ' + e.primary.join(' ') + ' ' + e.secondary.join(' ')).toLowerCase().includes(q));
    if (req.query.level) list = list.filter((e) => e.level === Number(req.query.level));
    const own = videos.ownIds(req.user.id), adm = adminVideos();
    const out = list.map((e) => ({ id: e.id, name: e.name, cat: e.cat, primary: e.primary, level: e.level, anim: e.anim, prop: e.prop, equip: e.equip, load: e.load,
      hasVideo: own.has(e.id) || !!adm[e.id], suitable: p ? exerciseAllowed(e, { ...p, level: 3 }) : true }));
    if (req.query.mine === '1') return res.json(out.filter((e) => e.suitable));
    res.json(out);
  });

  r.get('/exercises/:id', (req, res) => {
    const e = EXERCISE_MAP[req.params.id];
    if (!e) return res.status(404).json({ error: 'Übung nicht gefunden' });
    const p = svc.effectiveProfile(req.user.id);
    const plan = svc.getActivePlan(req.user.id);
    const presc = plan?.week.flatMap((d) => d.exercises || []).find((x) => x.exerciseId === e.id);
    const history = svc.exerciseHistory(req.user.id, e.id, 10)
      .map((h) => ({ ...h, best: Math.max(0, ...h.sets.filter((x) => x.weight > 0 && x.reps > 0).map((x) => Math.round(e1rm(x.weight, x.reps) * 10) / 10)) || null }));
    const base = presc || { sets: 3, repsMin: e.compound ? 8 : 10, repsMax: e.compound ? 12 : 15, rest: e.compound ? 90 : 60, weight: null, durationS: e.load === 'time' ? 30 : null };
    const sug = progressionSuggestion(e, base, history);
    const sr = { ...base, weight: sug.weight ?? base.weight, message: sug.message, status: sug.status };
    const vid = videos.get(req.user.id, e.id);
    res.json({
      ...e,
      video: vid?.url || null, videoSource: vid?.source || null,
      alternatives: e.alt.map((id) => EXERCISE_MAP[id]).filter(Boolean).map((a) => ({ id: a.id, name: a.name, level: a.level, anim: a.anim, suitable: p ? exerciseAllowed(a, { ...p, level: 3 }) : true })),
      recommendation: { ...sr, inPlan: !!presc },
      suitable: p ? exerciseAllowed(e, { ...p, level: 3 }) : true,
      history: history.map((h) => ({ date: h.date, sets: h.sets.map((s) => ({ weight: s.weight, reps: s.reps, duration_s: s.duration_s })), best: Math.round(Math.max(...h.sets.map((s) => e1rm(s.weight, s.reps)))) })),
    });
  });

  // Eigenes Übungsvideo hinterlegen (leere URL = entfernen)
  r.put('/exercises/:id/video', (req, res) => {
    if (!EXERCISE_MAP[req.params.id]) return res.status(404).json({ error: 'Übung nicht gefunden' });
    const rawUrl = String(req.body?.url || '').trim();
    if (!rawUrl) { videos.remove(req.user.id, req.params.id); const v = videos.get(req.user.id, req.params.id); return res.json({ video: v?.url || null, videoSource: v?.source || null }); }
    const url = normalizeVideoUrl(rawUrl);
    if (!url) return res.status(400).json({ error: 'Bitte einen Link von YouTube, Vimeo oder eine https-Videodatei (.mp4/.webm) angeben.' });
    videos.set(req.user.id, req.params.id, url);
    res.json({ video: url, videoSource: 'user' });
  });

  r.get('/exercises/:id/alternatives', (req, res) => {
    const p = svc.effectiveProfile(req.user.id);
    const list = alternativesFor(req.params.id, p, { easier: req.query.easier === '1' });
    res.json(list.map((a) => ({ id: a.id, name: a.name, level: a.level, anim: a.anim, prop: a.prop, primary: a.primary })));
  });

  r.get('/warmups', (req, res) => res.json({ warmups: WARMUPS, stretches: STRETCHES }));

  /* ---------------- Trainingsplan ---------------- */
  r.get('/plan', (req, res) => {
    const plan = svc.getActivePlan(req.user.id);
    if (!plan) return res.status(404).json({ error: 'Kein Trainingsplan' });
    const sched = weekSchedule(plan, svc.workoutsBetween(req.user.id, weekStart(), svc.today()));
    res.json({ plan, schedule: sched });
  });

  r.post('/plan/regenerate', wrap((req, res) => {
    const plan = svc.regeneratePlan(req.user.id, str(req.body?.reason) || 'Neu erstellt auf Wunsch');
    res.json({ plan });
  }));

  r.post('/plan/swap', wrap((req, res) => {
    const plan = svc.getActivePlan(req.user.id);
    const p = svc.effectiveProfile(req.user.id);
    if (!plan) throw new HttpError(404, 'Kein Plan');
    if (!EXERCISE_MAP[req.body.to]) throw bad('Unbekannte Übung');
    const n = replaceExerciseInPlan(plan, req.body.from, req.body.to, p);
    if (!n) throw bad('Übung ist nicht im Plan');
    svc.updatePlan(plan.id, plan);
    res.json({ plan, changed: n });
  }));

  // Trainingstag vorbereiten: Übungen + KI-Gewichtsvorschläge
  r.get('/workout/prepare', wrap((req, res) => {
    const userId = req.user.id;
    const plan = svc.getActivePlan(userId);
    if (!plan) throw new HttpError(404, 'Kein Plan');
    const sched = weekSchedule(plan, svc.workoutsBetween(userId, weekStart(), svc.today()));
    const dow = req.query.dow != null ? Number(req.query.dow) : sched.todayDow;
    let day = sched.days[dow];
    if (!day) throw bad('Ungültiger Tag');
    if (day.moved) {
      const src = sched.days.find((d) => d.key === day.moved.key);
      day = { ...src, dow, dayName: day.dayName, movedFrom: src.dayName };
    }
    if (day.type === 'rest') throw bad('An diesem Tag ist Ruhetag geplant.');
    const exercises = day.exercises.map((e) => {
      const ex = EXERCISE_MAP[e.exerciseId];
      const hist = svc.exerciseHistory(userId, e.exerciseId, 3);
      const sug = progressionSuggestion(ex, e, hist);
      return { ...e, anim: ex.anim, prop: ex.prop, primary: ex.primary, steps: ex.steps, position: ex.position, mistakes: ex.mistakes, video: videos.get(req.user.id, ex.id)?.url || null,
        suggestion: sug, last: hist[0] ? hist[0].sets.map((s) => ({ weight: s.weight, reps: s.reps, duration_s: s.duration_s })) : null };
    });
    res.json({ day: { ...day, exercises }, planId: plan.id });
  }));

  /* ---------------- Workouts ---------------- */
  r.post('/workouts', wrap((req, res) => {
    const userId = req.user.id;
    const b = req.body || {};
    const date = DATE_RE.test(b.date) ? b.date : svc.today();
    const exercises = Array.isArray(b.exercises) ? b.exercises.slice(0, 40) : [];
    if (!exercises.length) throw bad('Keine Übungen erfasst');
    // Idempotent: offline gespeicherte Trainings können mehrfach gesendet werden, ohne doppelt zu zählen
    const clientId = cid(b);
    if (clientId) {
      const ex = db.prepare('SELECT id, volume FROM workouts WHERE user_id = ? AND client_id = ?').get(userId, clientId);
      if (ex) return res.status(200).json({ id: ex.id, volume: Math.round(ex.volume || 0), insights: [], duplicate: true });
    }
    let volume = 0;
    const id = tx(db, () => {
      const info = db.prepare(`INSERT INTO workouts (user_id, plan_id, day_key, title, date, started_at, finished_at, duration_min, rating, notes, data, client_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(userId, num(b.planId, 0, 1e12), str(b.day_key, 60) || null, str(b.title, 120) || 'Training', date,
        str(b.started_at, 40) || null, str(b.finished_at, 40) || new Date().toISOString(), num(b.duration_min, 0, 600), num(b.rating, 1, 5), str(b.notes, 1000), '{}', clientId);
      const wid = Number(info.lastInsertRowid);
      const ins = db.prepare(`INSERT INTO set_logs (workout_id, user_id, exercise_id, set_no, weight, reps, target_reps, target_weight, duration_s, completed, date)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`);
      const summary = [];
      for (const e of exercises) {
        if (!EXERCISE_MAP[e.exerciseId]) continue;
        const sets = (Array.isArray(e.sets) ? e.sets : []).slice(0, 20);
        let n = 0;
        for (const s of sets) {
          const weight = s.weight === '' || s.weight == null ? null : num(s.weight, 0, 1000);
          const reps = s.reps === '' || s.reps == null ? null : num(s.reps, 0, 500);
          const dur = s.duration_s == null ? null : num(s.duration_s, 0, 36000);
          if (reps == null && dur == null) continue;
          n++;
          ins.run(wid, userId, e.exerciseId, n, weight, reps, num(s.target_reps, 0, 500), num(s.target_weight, 0, 1000), dur, s.completed === false ? 0 : 1, date);
          volume += (weight || 0) * (reps || 0);
        }
        if (n) summary.push({ exerciseId: e.exerciseId, name: EXERCISE_MAP[e.exerciseId].name, sets: n });
      }
      db.prepare('UPDATE workouts SET volume = ?, data = ? WHERE id = ?').run(volume, JSON.stringify({ summary }), wid);
      return wid;
    });
    const created = analyze(svc, userId);
    res.status(201).json({ id, volume: Math.round(volume), insights: created });
  }));

  r.get('/workouts', (req, res) => {
    const rows = db.prepare('SELECT id, title, date, duration_min, volume, rating, data FROM workouts WHERE user_id = ? ORDER BY date DESC, id DESC LIMIT ?')
      .all(req.user.id, Math.min(200, Number(req.query.limit) || 50));
    res.json(rows.map((w) => ({ ...w, data: parse(w.data, {}) })));
  });

  r.get('/workouts/:id', (req, res) => {
    const w = db.prepare('SELECT * FROM workouts WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!w) return res.status(404).json({ error: 'Nicht gefunden' });
    const sets = db.prepare('SELECT exercise_id, set_no, weight, reps, duration_s, completed FROM set_logs WHERE workout_id = ? ORDER BY id').all(w.id);
    res.json({ ...w, data: parse(w.data, {}), sets: sets.map((s) => ({ ...s, name: EXERCISE_MAP[s.exercise_id]?.name })) });
  });

  r.delete('/workouts/:id', (req, res) => {
    db.prepare('DELETE FROM workouts WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.json({ ok: true });
  });

  /* ---------------- Ernährung ---------------- */
  r.get('/nutrition/targets', (req, res) => res.json(svc.targets(req.user.id)));

  r.get('/mealplan', (req, res) => {
    let plan = svc.getMealPlan(req.user.id);
    if (!plan && svc.getProfile(req.user.id)) plan = svc.regenerateMealPlan(req.user.id);
    res.json({ plan, targets: svc.targets(req.user.id) });
  });
  r.post('/mealplan/regenerate', (req, res) => res.json({ plan: svc.regenerateMealPlan(req.user.id) }));

  r.get('/mealplan/substitutes', (req, res) => {
    const p = svc.effectiveProfile(req.user.id);
    res.json(substituteCandidates(String(req.query.food), p, { limit: 8 }).map((f) => ({ id: f.id, name: f.name, kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat })));
  });
  r.get('/mealplan/recipes', (req, res) => {
    const p = svc.effectiveProfile(req.user.id);
    const meal = String(req.query.meal || '');
    res.json(availableRecipes(p, meal).map((x) => ({ id: x.id, name: x.name, emoji: x.emoji, minutes: x.minutes, adapted: x.adapted, nutrients: nutrientsFor(x.ingredients) })));
  });
  r.post('/mealplan/swap-ingredient', wrap((req, res) => {
    const plan = svc.getMealPlan(req.user.id);
    if (!plan) throw new HttpError(404, 'Kein Ernährungsplan');
    swapIngredient(plan, Number(req.body.day), String(req.body.meal), String(req.body.food), String(req.body.to), svc.effectiveProfile(req.user.id));
    svc.updateMealPlan(plan.id, plan);
    res.json({ plan });
  }));
  r.post('/mealplan/swap-recipe', wrap((req, res) => {
    const plan = svc.getMealPlan(req.user.id);
    if (!plan) throw new HttpError(404, 'Kein Ernährungsplan');
    swapRecipe(plan, Number(req.body.day), String(req.body.meal), String(req.body.recipeId), svc.effectiveProfile(req.user.id));
    svc.updateMealPlan(plan.id, plan);
    res.json({ plan });
  }));
  // Mahlzeit aus dem Plan direkt ins Tagebuch übernehmen
  r.post('/mealplan/log', wrap((req, res) => {
    const plan = svc.getMealPlan(req.user.id);
    const m = plan?.days?.[Number(req.body.day)]?.meals?.[req.body.meal];
    if (!m) throw new HttpError(404, 'Mahlzeit nicht gefunden');
    const date = DATE_RE.test(req.body.date) ? req.body.date : svc.today();
    const c = cid(req.body);
    if (c && seen(db, 'food_entries', req.user.id, `${c}-0`)) return res.json({ ok: true, duplicate: true });
    const ins = db.prepare('INSERT INTO food_entries (user_id, date, meal, food_ref, name, grams, kcal, protein, carbs, fat, client_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    tx(db, () => {
      let n = 0;
      for (const i of m.ingredients) {
        const f = FOOD_MAP[i.food];
        if (!f) continue;
        const k = i.g / 100;
        ins.run(req.user.id, date, req.body.meal, `db:${f.id}`, f.name, i.g, f.kcal * k, f.protein * k, f.carbs * k, f.fat * k, c ? `${c}-${n++}` : null);
      }
    });
    res.json({ ok: true });
  }));
  r.get('/shopping-list', (req, res) => {
    const plan = svc.getMealPlan(req.user.id);
    if (!plan) return res.json([]);
    const days = req.query.days ? String(req.query.days).split(',').map(Number).filter((d) => d >= 0 && d <= 6) : null;
    res.json(shoppingList(plan, days));
  });
  r.get('/recipes/:id', (req, res) => {
    const rc = RECIPE_MAP[req.params.id];
    if (!rc) return res.status(404).json({ error: 'Rezept nicht gefunden' });
    res.json({ ...rc, ingredients: rc.ingredients.map((i) => ({ ...i, name: FOOD_MAP[i.food]?.name })), nutrients: nutrientsFor(rc.ingredients) });
  });

  /* ---------------- Lebensmittel ---------------- */
  r.get('/foods/search', wrap(async (req, res) => {
    const q = str(req.query.q, 80).toLowerCase();
    if (q.length < 2) return res.json([]);
    const p = svc.effectiveProfile(req.user.id) || {};
    const local = FOODS.filter((f) => f.name.toLowerCase().includes(q)).slice(0, 25)
      .map((f) => ({ ref: `db:${f.id}`, name: f.name, kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat, unit: f.unit || null, warning: foodAllowed(f, p) ? null : 'Passt nicht zu deiner Ernährung/Allergien' }));
    const custom = db.prepare('SELECT * FROM custom_foods WHERE (user_id = ? OR user_id IS NULL) AND (lower(name) LIKE ? OR lower(brand) LIKE ?) ORDER BY id DESC LIMIT 15')
      .all(req.user.id, `%${q}%`, `%${q}%`).map((f) => ({ ref: `custom:${f.id}`, name: f.brand ? `${f.name} (${f.brand})` : f.name, kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat }));
    let online = [];
    if (req.query.online === '1') online = await searchOnline(db, q);
    res.json([...custom, ...local, ...online]);
  }));

  // Zuletzt gegessene Lebensmittel (für Schnelleintrag mit der zuletzt verwendeten Menge)
  r.get('/foods/recent', (req, res) => {
    const rows = db.prepare(`SELECT food_ref, name, grams, kcal, protein, carbs, fat, MAX(id) last FROM food_entries
      WHERE user_id = ? AND food_ref IS NOT NULL GROUP BY food_ref ORDER BY last DESC LIMIT 12`).all(req.user.id);
    res.json(rows.map((r) => {
      const k = 100 / r.grams;
      return { ref: r.food_ref, name: r.name, lastGrams: r.grams, kcal: Math.round(r.kcal * k), protein: Math.round(r.protein * k * 10) / 10, carbs: Math.round(r.carbs * k * 10) / 10, fat: Math.round(r.fat * k * 10) / 10 };
    }));
  });
  r.get('/foods/barcode/:code', wrap(async (req, res) => {
    const code = String(req.params.code).replace(/\D/g, '');
    if (code.length < 6 || code.length > 14) throw bad('Ungültiger Barcode');
    const f = await lookupBarcode(db, code, req.user.id);
    if (!f) return res.status(404).json({ error: 'Produkt nicht gefunden. Du kannst es manuell erfassen.', barcode: code });
    res.json({ ref: `custom:${f.id}`, name: f.brand ? `${f.name} (${f.brand})` : f.name, kcal: f.kcal, protein: f.protein, carbs: f.carbs, fat: f.fat, barcode: code });
  }));

  r.post('/foods/custom', wrap((req, res) => {
    const b = req.body || {};
    const name = str(b.name, 120);
    const kcal = num(b.kcal, 0, 950);
    if (!name || kcal == null) throw bad('Name und Kalorien pro 100 g sind erforderlich.');
    const info = db.prepare('INSERT INTO custom_foods (user_id, barcode, name, brand, kcal, protein, carbs, fat, source) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(req.user.id, b.barcode ? String(b.barcode).replace(/\D/g, '').slice(0, 14) : null, name, str(b.brand, 80) || null, kcal, num(b.protein, 0, 100) || 0, num(b.carbs, 0, 100) || 0, num(b.fat, 0, 100) || 0, 'user');
    res.status(201).json({ ref: `custom:${info.lastInsertRowid}`, name, kcal, protein: Number(b.protein) || 0, carbs: Number(b.carbs) || 0, fat: Number(b.fat) || 0 });
  }));

  /* ---------------- Tagebuch / Tracker ---------------- */
  r.get('/diary', (req, res) => {
    const date = DATE_RE.test(req.query.date) ? req.query.date : svc.today();
    const entries = db.prepare('SELECT * FROM food_entries WHERE user_id = ? AND date = ? ORDER BY id').all(req.user.id, date);
    const totals = svc.dayNutrition(req.user.id, date);
    const water = svc.water(req.user.id, date);
    const targets = svc.targets(req.user.id);
    const p = svc.effectiveProfile(req.user.id);
    const tips = [];
    if (targets && totals.n >= 2 && totals.protein < targets.protein * 0.6 && new Date().getHours() >= 15 && date === svc.today()) {
      tips.push({ type: 'protein', text: `Noch ${Math.round(targets.protein - totals.protein)} g Eiweiss bis zum Ziel. Ideen: ${proteinSuggestions(p, 4).map((s) => s.name).join(', ')}.` });
    }
    res.json({ date, entries, totals, water, targets, tips });
  });

  r.post('/diary', wrap((req, res) => {
    const b = req.body || {};
    const date = DATE_RE.test(b.date) ? b.date : svc.today();
    const meal = Object.keys(MEAL_NAMES).includes(b.meal) ? b.meal : 'snack';
    const grams = num(b.grams, 1, 5000);
    if (!grams) throw bad('Bitte Menge in Gramm angeben.');
    let f;
    const ref = String(b.ref || '');
    if (ref.startsWith('db:')) f = FOOD_MAP[ref.slice(3)];
    else if (ref.startsWith('custom:')) {
      const c = db.prepare('SELECT * FROM custom_foods WHERE id = ? AND (user_id = ? OR user_id IS NULL)').get(Number(ref.slice(7)), req.user.id);
      if (c) f = { name: c.brand ? `${c.name} (${c.brand})` : c.name, kcal: c.kcal, protein: c.protein, carbs: c.carbs, fat: c.fat };
    }
    if (!f) throw bad('Lebensmittel nicht gefunden');
    const dup = seen(db, 'food_entries', req.user.id, cid(b));
    if (dup) return res.json({ id: dup.id, duplicate: true });
    const k = grams / 100;
    const info = db.prepare('INSERT INTO food_entries (user_id, date, meal, food_ref, name, grams, kcal, protein, carbs, fat, client_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(req.user.id, date, meal, ref, f.name, grams, f.kcal * k, f.protein * k, f.carbs * k, f.fat * k, cid(b));
    res.status(201).json({ id: Number(info.lastInsertRowid) });
  }));

  r.delete('/diary/:id', (req, res) => {
    db.prepare('DELETE FROM food_entries WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.json({ ok: true });
  });

  r.post('/water', wrap((req, res) => {
    const date = DATE_RE.test(req.body.date) ? req.body.date : svc.today();
    const ml = num(req.body.ml, -2000, 3000);
    if (!ml) throw bad('Ungültige Menge');
    const c = cid(req.body);
    if (!seen(db, 'water_logs', req.user.id, c)) {
      const amount = ml < 0 ? Math.max(ml, -svc.water(req.user.id, date)) : ml;
      db.prepare('INSERT INTO water_logs (user_id, date, ml, client_id) VALUES (?, ?, ?, ?)').run(req.user.id, date, amount, c);
    }
    res.json({ water: svc.water(req.user.id, date) });
  }));

  /* ---------------- Fortschritt ---------------- */
  r.get('/progress', (req, res) => {
    const userId = req.user.id;
    const profile = svc.getProfile(userId);
    const checkins = svc.checkins(userId);
    const from = daysAgo(Math.min(365, Number(req.query.days) || 90));
    const nutrition = svc.nutritionByDay(userId, daysAgo(29), svc.today());
    const workouts = db.prepare('SELECT date, duration_min, volume FROM workouts WHERE user_id = ? AND date >= ? AND finished_at IS NOT NULL ORDER BY date').all(userId, from);
    const weekly = {};
    for (const w of workouts) {
      const k = weekStart(new Date(w.date + 'T12:00:00'));
      weekly[k] ||= { week: k, count: 0, minutes: 0, volume: 0 };
      weekly[k].count++; weekly[k].minutes += w.duration_min || 0; weekly[k].volume += w.volume || 0;
    }
    // Kraftentwicklung der wichtigsten Übungen
    const top = db.prepare(`SELECT exercise_id, COUNT(DISTINCT workout_id) n FROM set_logs WHERE user_id = ? AND weight > 0 GROUP BY exercise_id ORDER BY n DESC LIMIT 4`).all(userId);
    const strength = top.map((t) => {
      const rows = db.prepare('SELECT date, MAX(weight * (1 + reps / 30.0)) e1rm, MAX(weight) maxw FROM set_logs WHERE user_id = ? AND exercise_id = ? AND weight > 0 GROUP BY workout_id ORDER BY date').all(userId, t.exercise_id);
      return { exerciseId: t.exercise_id, name: EXERCISE_MAP[t.exercise_id]?.name, points: rows.map((r) => ({ date: r.date, e1rm: Math.round(r.e1rm * 10) / 10, max: r.maxw })) };
    });
    const totals = db.prepare('SELECT COUNT(*) n, COALESCE(SUM(duration_min),0) minutes, COALESCE(SUM(volume),0) volume FROM workouts WHERE user_id = ? AND finished_at IS NOT NULL').get(userId);
    const goals = db.prepare('SELECT key, title, achieved_at FROM goals WHERE user_id = ? ORDER BY achieved_at DESC').all(userId);
    // Magermasse-Schätzung (Muskelaufbau) aus Gewicht + Körperfett
    const lean = checkins.filter((c) => c.weight && c.body_fat).map((c) => ({ date: c.date, lean: Math.round(c.weight * (1 - c.body_fat / 100) * 10) / 10 }));
    res.json({ profile: { weight: profile?.weight, target_weight: profile?.target_weight, goal: profile?.goal, training_days: profile?.training_days || [] }, checkins, nutrition, weekly: Object.values(weekly), strength, totals: { ...totals, streak: weekStreak(svc, userId) }, goals, lean, targets: svc.targets(userId) });
  });

  r.post('/checkins', wrap((req, res) => {
    const b = req.body || {};
    const date = DATE_RE.test(b.date) ? b.date : svc.today();
    const vals = {
      weight: num(b.weight, 30, 300), body_fat: num(b.body_fat, 3, 60), waist: num(b.waist, 40, 200), chest: num(b.chest, 50, 200),
      arm: num(b.arm, 15, 70), thigh: num(b.thigh, 25, 100), hip: num(b.hip, 50, 200), energy: num(b.energy, 1, 5), sleep: num(b.sleep, 0, 14),
    };
    if (Object.values(vals).every((v) => v == null)) throw bad('Bitte mindestens einen Wert eintragen.');
    const dup = seen(db, 'checkins', req.user.id, cid(b));
    if (dup) return res.json({ id: dup.id, insights: [], targets: svc.targets(req.user.id), duplicate: true });
    const info = db.prepare(`INSERT INTO checkins (user_id, date, weight, body_fat, waist, chest, arm, thigh, hip, energy, sleep, notes, source, client_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).run(req.user.id, date, vals.weight, vals.body_fat, vals.waist, vals.chest, vals.arm, vals.thigh, vals.hip, vals.energy, vals.sleep, str(b.notes, 500), 'manual', cid(b));
    const created = analyze(svc, req.user.id);
    res.status(201).json({ id: Number(info.lastInsertRowid), insights: created, targets: svc.targets(req.user.id) });
  }));

  r.delete('/checkins/:id', (req, res) => {
    db.prepare('DELETE FROM checkins WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.json({ ok: true });
  });

  /* ---------------- Erinnerungen & Kalender ---------------- */
  const calendarUrl = (req, userId) => {
    const row = db.prepare('SELECT token FROM calendar_tokens WHERE user_id = ?').get(userId);
    return row ? `${baseUrl(req)}/api/calendar/${row.token}.ics` : null;
  };
  r.get('/reminders', (req, res) => {
    res.json({ settings: sanitizeReminders(getSettings(req.user.id).reminders), calendarUrl: calendarUrl(req, req.user.id) });
  });
  r.put('/reminders', (req, res) => {
    const data = { ...getSettings(req.user.id), reminders: sanitizeReminders(req.body || {}) };
    db.prepare('INSERT INTO user_settings (user_id, data) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data').run(req.user.id, JSON.stringify(data));
    res.json({ settings: data.reminders, calendarUrl: calendarUrl(req, req.user.id) });
  });
  r.post('/calendar/token', (req, res) => {
    const token = crypto.randomBytes(24).toString('base64url');
    db.prepare('INSERT INTO calendar_tokens (user_id, token) VALUES (?, ?) ON CONFLICT(user_id) DO UPDATE SET token = excluded.token, created_at = datetime(\'now\')').run(req.user.id, token);
    res.status(201).json({ calendarUrl: calendarUrl(req, req.user.id) });
  });
  r.delete('/calendar/token', (req, res) => {
    db.prepare('DELETE FROM calendar_tokens WHERE user_id = ?').run(req.user.id);
    res.json({ ok: true });
  });
  r.get('/calendar.ics', (req, res) => {
    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="fitness-coach.ics"');
    res.send(buildCalendar(svc.getActivePlan(req.user.id), getSettings(req.user.id).reminders, { userId: req.user.id, baseUrl: baseUrl(req) }));
  });

  /* ---------------- Wochenrückblick ---------------- */
  /* ---------------- Wochenbericht per E-Mail ---------------- */
  const lastTest = new Map();
  const reportBase = (req) => appUrl || process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || baseUrl(req);
  r.get('/report/email', (req, res) => res.json({ ...reports.status(req.user.id), email: req.user.email }));
  r.put('/report/email', (req, res) => res.json({ ...reports.setEnabled(req.user.id, !!req.body?.enabled), email: req.user.email }));
  r.get('/report/email/preview', (req, res) => {
    const m = reports.build(req.user.id, reports.lastWeek(), { base: reportBase(req) });
    res.json({ subject: m.subject, html: m.html, week: m.review.monday });
  });
  r.post('/report/email/test', wrap(async (req, res) => {
    if (!mailer.available()) throw new HttpError(503, 'Der Server hat keinen E-Mail-Versand eingerichtet.');
    const t = lastTest.get(req.user.id) || 0;
    if (Date.now() - t < 60_000) throw new HttpError(429, 'Bitte warte eine Minute, bevor du erneut eine Testmail schickst.');
    lastTest.set(req.user.id, Date.now());
    try {
      const m = await reports.sendFor(req.user.id, reports.lastWeek(), { base: reportBase(req) });
      res.json({ ok: true, to: m.user.email });
    } catch (e) {
      console.error('[wochenbericht] Testmail:', e.message);
      throw new HttpError(502, 'Die E-Mail konnte nicht verschickt werden. Bitte später erneut versuchen.');
    }
  }));

  r.get('/review', (req, res) => {
    let monday = DATE_RE.test(req.query.week) ? weekMonday(new Date(req.query.week + 'T12:00:00')) : weekMonday(new Date(svc.today() + 'T12:00:00'));
    if (monday > svc.today()) monday = weekMonday(new Date(svc.today() + 'T12:00:00'));
    const first = db.prepare('SELECT MIN(created_at) c FROM users WHERE id = ?').get(req.user.id).c;
    const review = weeklyReview(svc, db, req.user.id, monday);
    res.json({ ...review, isCurrent: !review.complete, hasPrevious: !!first && weekMonday(new Date(String(first).slice(0, 10) + 'T12:00:00')) < monday });
  });

  /* ---------------- KI-Hinweise ---------------- */
  r.get('/insights', (req, res) => { analyze(svc, req.user.id); res.json(svc.insights(req.user.id, { includeDismissed: req.query.all === '1' })); });
  r.post('/insights/:id/dismiss', (req, res) => {
    db.prepare('UPDATE insights SET dismissed = 1 WHERE id = ? AND user_id = ?').run(req.params.id, req.user.id);
    res.json({ ok: true });
  });
  r.post('/insights/:id/apply', wrap((req, res) => {
    const ins = db.prepare('SELECT * FROM insights WHERE id = ? AND user_id = ?').get(req.params.id, req.user.id);
    if (!ins) throw new HttpError(404, 'Hinweis nicht gefunden');
    const data = parse(ins.data, {});
    let result = {};
    if (ins.action === 'swap_exercise') {
      const plan = svc.getActivePlan(req.user.id);
      replaceExerciseInPlan(plan, data.from, data.to, svc.effectiveProfile(req.user.id));
      svc.updatePlan(plan.id, plan);
      result = { message: `„${data.fromName}“ wurde durch „${data.toName}“ ersetzt.` };
    } else if (ins.action === 'regenerate_plan') {
      svc.regeneratePlan(req.user.id, 'Neue Trainingsreize nach Stagnation');
      result = { message: 'Dein Trainingsplan wurde mit neuen Reizen neu erstellt.' };
    } else throw bad('Für diesen Hinweis gibt es keine automatische Aktion.');
    db.prepare('UPDATE insights SET dismissed = 1 WHERE id = ?').run(ins.id);
    res.json(result);
  }));

  /* ---------------- KI-Coach ---------------- */
  r.get('/coach/messages', (req, res) => {
    res.json({ messages: db.prepare('SELECT id, role, content, created_at FROM chat_messages WHERE user_id = ? ORDER BY id DESC LIMIT 60').all(req.user.id).reverse(), ai: aiAvailable() });
  });
  r.post('/coach/messages', wrap(async (req, res) => {
    const message = str(req.body?.message, 2000);
    if (!message) throw bad('Leere Nachricht');
    const userId = req.user.id;
    const history = db.prepare('SELECT role, content FROM chat_messages WHERE user_id = ? ORDER BY id DESC LIMIT 16').all(userId).reverse();
    const profile = svc.effectiveProfile(userId);
    const targets = svc.targets(userId);
    const plan = svc.getActivePlan(userId);
    const stats = {
      trainings_letzte_30_tage: svc.workoutsBetween(userId, daysAgo(29), svc.today()).length,
      gewichtsverlauf: svc.checkins(userId).filter((c) => c.weight).slice(-6).map((c) => `${c.date}: ${c.weight} kg`),
      ernaehrung_letzte_tage: svc.nutritionByDay(userId, daysAgo(6), svc.today()).map((d) => `${d.date}: ${Math.round(d.kcal)} kcal / ${Math.round(d.protein)} g Eiweiss`),
    };
    const today = svc.today();
    const review = weeklyReview(svc, db, userId, weekMonday(new Date(today + 'T12:00:00')));
    stats.diese_woche = { score: review.score, trainings: `${review.training.done}/${review.training.planned}`, gut: review.good, verbesserung: review.improve };
    const context = buildContext({ profile, targets, plan, stats, insights: svc.insights(userId) });
    db.prepare('INSERT INTO chat_messages (user_id, role, content) VALUES (?, ?, ?)').run(userId, 'user', message);
    const reply = await coachReply({ history, message, context, profile, targets, review });
    const info = db.prepare('INSERT INTO chat_messages (user_id, role, content) VALUES (?, ?, ?)').run(userId, 'assistant', reply.text);
    res.json({ id: Number(info.lastInsertRowid), role: 'assistant', content: reply.text, source: reply.source });
  }));
  r.delete('/coach/messages', (req, res) => {
    db.prepare('DELETE FROM chat_messages WHERE user_id = ?').run(req.user.id);
    res.json({ ok: true });
  });

  /* ---------------- Daten & Integrationen ---------------- */
  r.get('/export', (req, res) => {
    const u = req.user.id;
    const q = (sql) => db.prepare(sql).all(u);
    res.setHeader('Content-Disposition', 'attachment; filename="fitness-coach-export.json"');
    res.json({
      exportedAt: new Date().toISOString(), user: req.user, profile: svc.getProfile(u), plan: svc.getActivePlan(u), mealPlan: svc.getMealPlan(u),
      checkins: q('SELECT * FROM checkins WHERE user_id = ?'), workouts: q('SELECT * FROM workouts WHERE user_id = ?'),
      sets: q('SELECT * FROM set_logs WHERE user_id = ?'), foodEntries: q('SELECT * FROM food_entries WHERE user_id = ?'),
      water: q('SELECT * FROM water_logs WHERE user_id = ?'), videos: q('SELECT exercise_id, url FROM user_videos WHERE user_id = ?'),
      healthDaily: q('SELECT * FROM health_daily WHERE user_id = ?'), healthActivities: q('SELECT * FROM health_activities WHERE user_id = ?'), goals: q('SELECT * FROM goals WHERE user_id = ?'),
    });
  });

  // Import aus Apple Health / Health Connect (native App) oder Kurzbefehlen. Wiederholte Syncs erzeugen keine Duplikate.
  r.post('/integrations/health', wrap((req, res) => {
    const result = health.importData(req.user.id, req.body || {});
    if (result.checkins) analyze(svc, req.user.id);
    res.json({ imported: result.checkins, ...result });
  }));
  r.get('/health', (req, res) => {
    const today = svc.today();
    res.json({ connected: health.hasData(req.user.id), daily: health.daily(req.user.id, daysAgo(29), today), activities: health.activities(req.user.id, daysAgo(29), today) });
  });

  r.delete('/account', wrap((req, res) => {
    const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
    if (!verifyPassword(String(req.body?.password || ''), u.password_hash)) throw bad('Passwort ist falsch.');
    db.prepare('DELETE FROM users WHERE id = ?').run(u.id);
    res.json({ ok: true });
  }));

  r.use((err, req, res, next) => {
    const status = err.status || 500;
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 ? 'Interner Fehler – bitte erneut versuchen.' : err.message });
  });
  return r;
}

function weekStreak(svc, userId) {
  // Anzahl aufeinanderfolgender Wochen (inkl. aktueller, falls schon trainiert) mit mindestens einem Training
  let streak = 0;
  const d = new Date();
  for (let i = 0; i < 104; i++) {
    const mon = weekStart(d);
    const sun = new Date(mon + 'T12:00:00'); sun.setDate(sun.getDate() + 6);
    const n = svc.workoutsBetween(userId, mon, isoDate(sun)).length;
    if (n > 0) streak++;
    else if (i > 0) break;
    d.setDate(d.getDate() - 7);
  }
  return streak;
}
