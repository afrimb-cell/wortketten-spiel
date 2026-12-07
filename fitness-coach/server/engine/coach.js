// KI-Personal-Trainer: Claude-Anbindung mit regelbasiertem Fallback (funktioniert auch ohne API-Schlüssel)
import Anthropic from '@anthropic-ai/sdk';
import fs from 'node:fs';
import path from 'node:path';
import { EXERCISES } from '../data/exercises.js';
import { GOALS, proteinSuggestions } from './nutrition.js';
import { LEVEL_NAMES } from '../data/exercises.js';

const MODEL = process.env.COACH_MODEL || 'claude-opus-5-5';
let client = null;
let clientError = null;

function getClient() {
  if (client || clientError) return client;
  if (process.env.COACH_AI === 'off') { clientError = 'disabled'; return null; }
  const home = process.env.HOME || '';
  const hasCreds = process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN || process.env.ANTHROPIC_PROFILE
    || process.env.ANTHROPIC_FEDERATION_RULE_ID || (home && fs.existsSync(path.join(home, '.config', 'anthropic')));
  if (!hasCreds) { clientError = 'no-credentials'; return null; }
  try {
    client = new Anthropic();
  } catch (e) {
    clientError = e.message;
    client = null;
  }
  return client;
}

export function aiAvailable() {
  return !!getClient();
}

const SYSTEM = `Du bist „Coach“, ein erfahrener, motivierender Personal Trainer und Ernährungsberater in einer Schweizer Fitness-App.
Antworte immer auf Deutsch (Schweizer Schreibweise: „ss“ statt „ß“), freundlich, konkret und kurz (meist 3–8 Sätze oder eine kurze Liste).
Nutze die Benutzerdaten unten, um individuell zu antworten: Ziel, Level, Plan, Ernährungsziele, Fortschritt und Einschränkungen.
Gib konkrete Zahlen (Sätze, Wiederholungen, Gewichte, Pausen, Gramm) statt allgemeiner Ratschläge.
Berücksichtige Verletzungen/Einschränkungen strikt; bei Schmerzen, Krankheit oder medizinischen Fragen empfiehl eine Fachperson (Arzt/Physiotherapie).
Keine Diagnosen, keine Medikamente, keine extremen Diäten (nie unter Grundumsatz), keine leistungssteigernden Substanzen.
Schweizer Lebensmittel und Produkte sind willkommen (z. B. Magerquark, Hüttenkäse, Ruchbrot, Birchermüesli).
Formatiere mit kurzen Absätzen oder Aufzählungen mit „•“. Kein Markdown-Header.`;

export function buildContext({ profile, targets, plan, stats, insights }) {
  const lines = [];
  if (profile) {
    lines.push(`Name: ${profile.name || '-'}; Alter ${profile.age}; Geschlecht ${profile.sex}; Grösse ${profile.height} cm; Gewicht ${profile.weight} kg; Wunschgewicht ${profile.target_weight || '-'} kg; Körperfett ${profile.bodyFat || '-'} %`);
    lines.push(`Ziel: ${GOALS[profile.goal] || profile.goal}; Level: ${LEVEL_NAMES[profile.level] || profile.level}; ${profile.days_per_week}×/Woche à ${profile.session_minutes} Min; Ort: ${profile.location === 'gym' ? 'Fitnessstudio' : 'Zuhause'}`);
    lines.push(`Geräte: ${(profile.equipment || []).join(', ') || (profile.location === 'gym' ? 'alle' : 'keine')}; Verletzungen: ${(profile.injuries || []).join(', ') || 'keine'} ${profile.injury_notes ? '(' + profile.injury_notes + ')' : ''}`);
    lines.push(`Ernährung: ${profile.diet || 'normal'}; Allergien: ${(profile.allergies || []).join(', ') || 'keine'}; Beruf/Aktivität: ${profile.job || '-'} / ${profile.job_activity || '-'}`);
  }
  if (targets) lines.push(`Tagesziele: ${targets.kcal} kcal, Eiweiss ${targets.protein} g, KH ${targets.carbs} g, Fett ${targets.fat} g, Wasser ${targets.water} ml (TDEE ${targets.tdee})`);
  if (plan) {
    lines.push(`Trainingsplan (${plan.split}):`);
    for (const d of plan.week) {
      if (d.type === 'rest') lines.push(`  ${d.dayName}: Ruhetag`);
      else lines.push(`  ${d.dayName}: ${d.title} – ${(d.exercises || []).map((e) => `${e.name} ${e.sets}×${e.repsMax ? e.repsMin + '-' + e.repsMax : Math.round((e.durationS || 0) / 60) + 'min'}${e.weight ? ' @' + e.weight + 'kg' : ''}`).join('; ')}`);
    }
  }
  if (stats) lines.push(`Statistik: ${JSON.stringify(stats)}`);
  if (insights?.length) lines.push(`Aktuelle Hinweise: ${insights.slice(0, 5).map((i) => i.title + ': ' + i.message).join(' | ')}`);
  return lines.join('\n');
}

export async function coachReply({ history, message, context, profile, targets, review }) {
  const c = getClient();
  if (c) {
    try {
      const messages = [...history.slice(-16).map((m) => ({ role: m.role, content: m.content })), { role: 'user', content: message }];
      // Sicherstellen, dass die Konversation mit "user" beginnt
      while (messages.length && messages[0].role !== 'user') messages.shift();
      const response = await c.beta.messages.create({
        model: MODEL,
        max_tokens: 16000,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'low' },
        system: [{ type: 'text', text: SYSTEM }, { type: 'text', text: `BENUTZERDATEN:\n${context}` }],
        messages,
      });
      if (response.stop_reason === 'refusal') {
        return { text: 'Dazu kann ich leider keine Auskunft geben. Frag mich gerne etwas zu Training, Ernährung oder Regeneration!', source: 'ai' };
      }
      const text = response.content.filter((b) => b.type === 'text').map((b) => b.text).join('\n').trim();
      if (text) return { text, source: 'ai' };
    } catch (e) {
      if (e instanceof Anthropic.AuthenticationError) { clientError = 'auth'; client = null; }
      console.warn('[coach] KI nicht verfügbar, verwende Regel-Coach:', e?.status || '', e?.message);
    }
  }
  return { text: ruleBasedReply(message, { profile, targets, review }), source: 'rules' };
}

/* ---------------- Regelbasierter Coach ---------------- */
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');

export function findExerciseInText(text) {
  const t = norm(text);
  let best = null, bestLen = 0;
  for (const e of EXERCISES) {
    const names = [e.name, e.name.split('(')[0], e.id.replace(/_/g, ' ')];
    for (const n of names) {
      const nn = norm(n).trim();
      if (nn.length > 3 && t.includes(nn) && nn.length > bestLen) { best = e; bestLen = nn.length; }
    }
  }
  return best;
}

export function ruleBasedReply(message, { profile, targets, review }) {
  const t = norm(message);
  const ex = findExerciseInText(message);
  const name = profile?.name ? `${profile.name}, ` : '';
  if (review && /(woche|ruckblick|bilanz|wie lauft|wie war|fortschritt|wie stehe)/.test(t) && !ex) {
    const list = (arr) => arr.map((x) => '• ' + x).join('\n');
    return `${review.headline} – Wochen-Score ${review.score}/100${review.complete ? '' : ' (Zwischenstand)'}.\n\n${review.good.length ? `Das lief gut:\n${list(review.good)}\n\n` : ''}${review.improve.length ? `Da geht noch mehr:\n${list(review.improve)}\n\n` : ''}Dein Fokus:\n${list(review.next)}\n\nDen ganzen Rückblick findest du unter Fortschritt → Wochenrückblick.`;
  }
  if (ex && /(wie|technik|ausfuhr|erklar|richtig|fehler|anleitung)/.test(t)) {
    return `So machst du „${ex.name}“ richtig:\n\nPosition: ${ex.position}\n\n${ex.steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}\n\nHäufige Fehler:\n${ex.mistakes.map((m) => '• ' + m).join('\n')}\n\nTrainiert: ${ex.primary.join(', ')}${ex.secondary.length ? ' (+ ' + ex.secondary.join(', ') + ')' : ''}.`;
  }
  if (ex && /(schaff|zu schwer|schmerz|alternative|ersetz|kann nicht)/.test(t)) {
    return `Kein Problem – für „${ex.name}“ eignen sich diese Alternativen: ${ex.alt.join(', ').replace(/_/g, ' ')}. Im Live-Training kannst du mit „Zu schwer“ direkt tauschen. ${/schmerz/.test(t) ? 'Bei Schmerzen bitte sofort abbrechen und ggf. eine Fachperson (Arzt/Physio) fragen.' : ''}`;
  }
  if (/(pause|satzpause|erholungszeit)/.test(t)) {
    return 'Pausenzeiten-Richtwerte:\n• Schwere Grundübungen (3–6 Wdh.): 2–3 Min.\n• Muskelaufbau (6–12 Wdh.): 60–120 s\n• Isolationsübungen/Ausdauer (12–20 Wdh.): 45–75 s\nIm Live-Training startet der Pausentimer automatisch mit der empfohlenen Zeit.';
  }
  if (/(eiweiss|protein)/.test(t)) {
    const s = proteinSuggestions(profile || {}, 6);
    return `${name}dein Eiweissziel liegt bei ${targets?.protein ?? '–'} g pro Tag. Verteile es auf 3–5 Mahlzeiten à 25–40 g.\n\nGute Quellen für dich:\n${s.map((x) => `• ${x.name}: ${x.protein} g / 100 g`).join('\n')}`;
  }
  if (/(kalorien|kcal|abnehmen|defizit|zunehmen)/.test(t)) {
    return `${name}dein Tagesziel: ${targets?.kcal ?? '–'} kcal (Gesamtumsatz ca. ${targets?.tdee ?? '–'} kcal). Makros: ${targets?.protein} g Eiweiss, ${targets?.carbs} g Kohlenhydrate, ${targets?.fat} g Fett. Trage deine Mahlzeiten im Tracker ein – ich passe die Ziele automatisch an, wenn sich dein Gewicht verändert.`;
  }
  if (/(muskelkater|regeneration|erholung|mude|schlaf|ruhetag)/.test(t)) {
    return 'Regeneration ist Teil des Trainings:\n• 7–9 Stunden Schlaf\n• 1.6–2.2 g Eiweiss pro kg Körpergewicht\n• Leichte Bewegung an Ruhetagen (Spaziergang, Mobility)\n• Bei starkem Muskelkater dieselbe Muskelgruppe 48 h schonen\n• Fühlst du dich mehrere Tage schlapp: Volumen eine Woche um 30–40 % reduzieren (Deload).';
  }
  if (/(motivation|keine lust|motivier|aufgeben|schaffe es nicht)/.test(t)) {
    const tips = ['Du musst heute nicht perfekt sein – nur auftauchen. Selbst 20 Minuten zählen!', 'Fortschritt ist nicht linear. Schau in „Fortschritt“, wie weit du schon gekommen bist.', 'Plane dein Training wie einen Termin – und belohne dich nach der Woche mit etwas Schönem.', 'Disziplin schlägt Motivation: Starte mit dem Aufwärmen, der Rest kommt von alleine.'];
    return `${name}${tips[Math.floor(Math.random() * tips.length)]} 💪`;
  }
  if (/(gewicht|wie schwer|kg)/.test(t) && ex) {
    return `Für „${ex.name}“: Wähle ein Gewicht, bei dem die letzten 1–2 Wiederholungen schwer, aber technisch sauber sind. Schaffst du in allen Sätzen die obere Wiederholungszahl, erhöhe ich das Gewicht automatisch beim nächsten Mal.`;
  }
  if (/(aufwarm|warm)/.test(t)) return 'Wärme dich 5–8 Min. auf: lockeres Cardio (Hampelmann/Velo), dann dynamische Mobilität (Arm-/Hüftkreisen) und 1–2 leichte Aufwärmsätze der ersten Übung. Dein Plan enthält passende Aufwärmübungen für jeden Tag.';
  if (/(dehn|stretch|beweglich)/.test(t)) return 'Nach dem Training 5 Min. statisch dehnen (je 20–30 s), vor dem Training lieber dynamisch. Die passenden Dehnübungen findest du am Ende jeder Einheit.';
  if (ex) return `„${ex.name}“ trainiert ${ex.primary.join(', ')}. Schwierigkeitsgrad: ${LEVEL_NAMES[ex.level]}. Frag mich z. B. „Wie mache ich ${ex.name} richtig?“`;
  return `${name}ich bin dein Coach! Frag mich zum Beispiel:\n• „Wie mache ich Kniebeugen richtig?“\n• „Wie lange soll ich zwischen den Sätzen pausieren?“\n• „Was kann ich essen, um mehr Eiweiss zu bekommen?“\n• „Ich schaffe keine Klimmzüge – Alternative?“\n• „Ich habe Muskelkater, soll ich trainieren?“\n\n(Hinweis: Der erweiterte KI-Modus ist aktiv, sobald der Server mit einem Anthropic-API-Zugang konfiguriert ist.)`;
}

export function dailyTip(profile, { workoutToday, proteinLeft } = {}) {
  const tips = [];
  if (workoutToday) tips.push(`Heute steht „${workoutToday}“ an. Iss 1–2 h vorher eine Mahlzeit mit Kohlenhydraten und Eiweiss.`);
  if (proteinLeft > 40) tips.push(`Dir fehlen heute noch ca. ${Math.round(proteinLeft)} g Eiweiss – z. B. 250 g Magerquark (30 g) oder 150 g Pouletbrust (35 g).`);
  if (profile?.goal === 'abnehmen') tips.push('Viel Gemüse auf dem Teller sorgt für Sättigung bei wenig Kalorien.');
  if (profile?.goal === 'muskelaufbau') tips.push('Progressive Überlastung ist der Schlüssel: Steigere Gewicht oder Wiederholungen jede Woche ein wenig.');
  tips.push('Trinke über den Tag verteilt Wasser – schon 2 % Flüssigkeitsverlust reduziert die Leistung.');
  tips.push('Qualität vor Quantität: Lieber ein sauberer Satz weniger als einer mit schlechter Technik.');
  return tips[0];
}
