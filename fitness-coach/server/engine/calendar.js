// Kalender-Export (iCalendar, RFC 5545): Trainingstage und wöchentlicher Check-in mit Erinnerungen.
// Wird als Abo-Link bereitgestellt, damit iPhone/Android-Kalender Änderungen am Plan automatisch übernehmen.
import { isoDate } from './training.js';

export const DEFAULT_REMINDERS = {
  trainingTime: '18:00',   // Uhrzeit der Trainingstermine
  alarmMinutes: 30,        // Erinnerung vor dem Training (0 = keine)
  checkin: true,           // wöchentlicher Check-in-Termin
  checkinDow: 6,           // 0 = Montag … 6 = Sonntag
  checkinTime: '08:00',
};

const BYDAY = ['MO', 'TU', 'WE', 'TH', 'FR', 'SA', 'SU'];
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function sanitizeReminders(b = {}) {
  const r = { ...DEFAULT_REMINDERS };
  if (TIME_RE.test(b.trainingTime)) r.trainingTime = b.trainingTime;
  if (TIME_RE.test(b.checkinTime)) r.checkinTime = b.checkinTime;
  const a = Number(b.alarmMinutes);
  if ([0, 10, 15, 30, 60, 120].includes(a)) r.alarmMinutes = a;
  if (b.checkin !== undefined) r.checkin = !!b.checkin;
  const d = Number(b.checkinDow);
  if (Number.isInteger(d) && d >= 0 && d <= 6) r.checkinDow = d;
  return r;
}

// Text-Escaping und Zeilenfaltung nach RFC 5545 (max. 75 Oktette pro Zeile)
const escText = (s) => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
function fold(line) {
  const bytes = Buffer.from(line, 'utf8');
  if (bytes.length <= 75) return line;
  const out = [];
  let cur = '', len = 0, limit = 75;
  for (const ch of line) {
    const l = Buffer.byteLength(ch);
    if (len + l > limit) { out.push(cur); cur = ''; len = 0; limit = 74; }
    cur += ch; len += l;
  }
  out.push(cur);
  return out.join('\r\n ');
}
const stamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
const local = (dateIso, time) => `${dateIso.replace(/-/g, '')}T${time.replace(':', '')}00`;

function mondayOf(d) {
  const x = new Date(d); x.setHours(12, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return x;
}

/**
 * @param plan      aktiver Trainingsplan
 * @param settings  Erinnerungs-Einstellungen
 * @param opts      { userId, baseUrl, now }
 */
export function buildCalendar(plan, settings, { userId, baseUrl = '', now = new Date() } = {}) {
  const s = sanitizeReminders(settings);
  const mon = mondayOf(now);
  const dateFor = (dow) => { const d = new Date(mon); d.setDate(d.getDate() + dow); return isoDate(d); };
  const lines = [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fitness Coach//Trainingsplan//DE', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'X-WR-CALNAME:Fitness Coach – Training', 'X-WR-CALDESC:Dein persönlicher Trainingsplan', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H',
  ];
  const dtstamp = stamp(now);
  const alarm = (min, text) => (min == null ? [] : ['BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${escText(text)}`, `TRIGGER:${min > 0 ? '-' : ''}PT${min}M`, 'END:VALARM']);

  for (const d of plan?.week || []) {
    if (d.type === 'rest') continue;
    const minutes = Math.max(20, d.estMinutes || 60);
    const desc = [
      d.focusNames?.length ? `Fokus: ${d.focusNames.join(', ')}` : '',
      '',
      ...(d.exercises || []).map((e) => `• ${e.name}: ${e.sets} × ${e.repsMax ? (e.repsMin === e.repsMax ? e.repsMax : `${e.repsMin}–${e.repsMax}`) : `${e.durationS || 30} s`}`),
      '',
      'Deine aktuellen Gewichte und Ziel-Wiederholungen zeigt dir die App beim Start.',
      baseUrl ? `Training starten: ${baseUrl}/#/training/live/${d.dow}` : '',
    ].filter((x, i, a) => x !== '' || (a[i - 1] !== '' && i > 0)).join('\n').trim();
    lines.push(
      'BEGIN:VEVENT',
      `UID:fc-${userId}-training-${d.dow}@fitness-coach`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART:${local(dateFor(d.dow), s.trainingTime)}`,
      `DURATION:PT${minutes}M`,
      `RRULE:FREQ=WEEKLY;BYDAY=${BYDAY[d.dow]}`,
      `SUMMARY:${escText(`🏋️ ${d.title}`)}`,
      `DESCRIPTION:${escText(desc)}`,
      ...(baseUrl ? [`URL:${baseUrl}/#/training/live/${d.dow}`] : []),
      'CATEGORIES:Training',
      ...alarm(s.alarmMinutes || null, `Gleich Training: ${d.title}`),
      'END:VEVENT',
    );
  }
  if (s.checkin) {
    lines.push(
      'BEGIN:VEVENT',
      `UID:fc-${userId}-checkin@fitness-coach`,
      `DTSTAMP:${dtstamp}`,
      `DTSTART:${local(dateFor(s.checkinDow), s.checkinTime)}`,
      'DURATION:PT10M',
      'RRULE:FREQ=WEEKLY',
      `SUMMARY:${escText('⚖️ Wöchentlicher Check-in')}`,
      `DESCRIPTION:${escText(`Gewicht und Taille eintragen – nüchtern, vor dem Frühstück. Danach den Wochenrückblick ansehen.${baseUrl ? `\n${baseUrl}/#/progress` : ''}`)}`,
      'CATEGORIES:Check-in',
      ...alarm(0, 'Zeit für deinen wöchentlichen Check-in'),
      'END:VEVENT',
    );
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}
