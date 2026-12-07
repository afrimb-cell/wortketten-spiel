// Brücke zur nativen App (Capacitor): Apple Health (iOS) bzw. Health Connect (Android)
// Im Browser sind alle Funktionen inaktiv. Plugin: @capgo/capacitor-health
import { api } from './api.js';
import { APP_ID } from './config.js';

const cap = () => globalThis.Capacitor;
export const isNative = () => !!cap()?.isNativePlatform?.();
export const platform = () => cap()?.getPlatform?.() || 'web';
export const healthName = () => (platform() === 'android' ? 'Health Connect' : 'Apple Health');

let plugin = null;
const Health = () => (plugin ||= cap().registerPlugin('Health'));

const READ = ['weight', 'bodyFat', 'steps', 'calories', 'sleep', 'restingHeartRate', 'workouts'];
const WRITE = ['weight', 'bodyFat', 'dietaryWater'];
const KEY = 'fc_health';
const AUTO_SYNC_MS = 30 * 60 * 1000;

export const healthState = {
  get: () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } },
  set: (v) => localStorage.setItem(KEY, JSON.stringify({ ...healthState.get(), ...v })),
};

const pad = (n) => String(n).padStart(2, '0');
const localDate = (iso) => { const d = new Date(iso); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const own = (s) => s.sourceId === APP_ID; // selbst geschriebene Werte nicht wieder importieren
const SLEEPING = new Set(['asleep', 'rem', 'deep', 'light']);

export async function healthAvailable() {
  if (!isNative()) return { available: false, reason: 'web' };
  try { return await Health().isAvailable(); } catch (e) { return { available: false, reason: e.message }; }
}

export async function connectHealth() {
  const status = await Health().requestAuthorization({ read: READ, write: WRITE, requestHistoryAccess: true });
  healthState.set({ enabled: true });
  const result = await syncHealth({ days: 60, force: true });
  return { status, result };
}

export function disconnectHealth() { healthState.set({ enabled: false }); }

const safe = async (fn, fallback) => { try { return await fn(); } catch { return fallback; } };

/** Liest die letzten Tage aus Health und überträgt sie an den Server. */
let running = null;
export function syncHealth({ days = 7, force = false } = {}) {
  if (!isNative() || !healthState.get().enabled) return Promise.resolve(null);
  if (!force && Date.now() - (healthState.get().lastSync || 0) < AUTO_SYNC_MS) return Promise.resolve(null);
  if (running) return running;
  running = (async () => {
    const H = Health();
    const start = new Date(); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - days + 1);
    const range = { startDate: start.toISOString(), endDate: new Date().toISOString() };

    // Gewicht & Körperfett: letzter Wert pro Tag
    const perDay = {};
    for (const [type, key] of [['weight', 'weight'], ['bodyFat', 'body_fat']]) {
      const r = await safe(() => H.readSamples({ dataType: type, ...range, limit: 500, ascending: true }), { samples: [] });
      for (const s of r.samples || []) {
        if (own(s)) continue;
        const d = localDate(s.startDate);
        (perDay[d] ||= { date: d })[key] = Math.round(s.value * 10) / 10;
      }
    }

    // Tageswerte
    const daily = {};
    const day = (d) => (daily[d] ||= { date: d });
    const agg = async (dataType, aggregation, key, round = Math.round) => {
      const r = await safe(() => H.queryAggregated({ dataType, ...range, bucket: 'day', aggregation }), { samples: [] });
      for (const b of r.samples || []) if (b.value != null && (b.value > 0 || key !== 'steps')) day(localDate(b.startDate))[key] = round(b.value);
    };
    await agg('steps', 'sum', 'steps');
    await agg('calories', 'sum', 'active_kcal');
    await agg('restingHeartRate', 'average', 'resting_hr');

    // Schlaf: zählt zum Tag des Aufwachens; bei mehreren Quellen (iPhone + Watch) den grössten Wert nehmen
    const sl = await safe(() => H.readSamples({ dataType: 'sleep', ...range, limit: 2000, ascending: true }), { samples: [] });
    const sleepBy = {};
    for (const s of sl.samples || []) {
      let min = 0;
      if (s.stages?.length) min = s.stages.filter((x) => SLEEPING.has(x.stage)).reduce((a, x) => a + x.durationMinutes, 0);
      else if (!s.sleepState || SLEEPING.has(s.sleepState)) min = s.value;
      if (!min) continue;
      const k = `${localDate(s.endDate)}|${s.sourceName || ''}`;
      sleepBy[k] = (sleepBy[k] || 0) + min;
    }
    for (const [k, min] of Object.entries(sleepBy)) {
      const d = k.split('|')[0];
      day(d).sleep_hours = Math.max(day(d).sleep_hours || 0, Math.round(min / 6) / 10);
    }

    // Workouts (z. B. Apple Watch, Garmin, Strava)
    const wr = await safe(() => H.queryWorkouts({ ...range, limit: 200, ascending: true }), { workouts: [] });
    const workouts = (wr.workouts || []).filter((w) => !own(w) && w.duration >= 60).map((w) => ({
      id: w.platformId || `${w.startDate}-${w.workoutType}`,
      type: w.workoutType, date: localDate(w.startDate), start: w.startDate,
      duration_min: Math.round(w.duration / 60), kcal: w.totalEnergyBurned != null ? Math.round(w.totalEnergyBurned) : null,
      distance_km: w.totalDistance ? Math.round(w.totalDistance / 100) / 10 : null, source_name: w.sourceName, source_id: w.sourceId,
    }));

    const payload = { source: platform() === 'android' ? 'health_connect' : 'apple_health', samples: Object.values(perDay), daily: Object.values(daily), workouts };
    const res = await api.post('/integrations/health', payload);
    healthState.set({ lastSync: Date.now(), lastResult: res });
    window.dispatchEvent(new CustomEvent('fc:health-synced', { detail: res }));
    return res;
  })().finally(() => { running = null; });
  return running;
}

// In der App erfasste Werte nach Health zurückschreiben (Gewicht/Körperfett vom Check-in, Wasser)
window.addEventListener('fc:logged', ({ detail }) => {
  if (!isNative() || !healthState.get().enabled || !detail) return;
  const { path, body } = detail;
  const H = Health();
  const when = body.date === localDate(new Date().toISOString()) ? new Date().toISOString() : new Date(body.date + 'T12:00:00').toISOString();
  if (path === '/checkins') {
    if (body.weight) safe(() => H.saveSample({ dataType: 'weight', value: Number(body.weight), startDate: when }));
    if (body.body_fat) safe(() => H.saveSample({ dataType: 'bodyFat', value: Number(body.body_fat), startDate: when }));
  }
  if (path === '/water' && body.ml > 0) safe(() => H.saveSample({ dataType: 'dietaryWater', value: body.ml / 1000, startDate: when }));
});

// Beim Öffnen und beim Zurückkehren in die App im Hintergrund synchronisieren
export function startHealthAutoSync() {
  if (!isNative()) return;
  const run = () => syncHealth().catch(() => {});
  run();
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') run(); });
}

export async function openHealthSettings() {
  if (platform() === 'android') await safe(() => Health().openHealthConnectSettings());
}
