// Übungsvideos: Admin-Zuordnung (config/videos.json) und eigene Videos der Nutzer
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const FILE = process.env.VIDEOS_FILE || path.join(here, '..', 'config', 'videos.json');

/** Prüft eine Video-URL und gibt eine kanonische Form zurück (oder null, wenn nicht erlaubt). */
export function normalizeVideoUrl(input) {
  let u;
  try { u = new URL(String(input || '').trim()); } catch { return null; }
  if (u.protocol !== 'https:') return null;
  const host = u.hostname.replace(/^www\.|^m\./, '');
  const ID = /^[\w-]{11}$/;
  if (host === 'youtu.be') { const id = u.pathname.slice(1); return ID.test(id) ? `https://www.youtube.com/watch?v=${id}` : null; }
  if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    const id = u.searchParams.get('v') || (u.pathname.match(/^\/(?:embed|shorts|live)\/([\w-]{11})/) || [])[1];
    return ID.test(id || '') ? `https://www.youtube.com/watch?v=${id}` : null;
  }
  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const id = (u.pathname.match(/(?:^|\/)(\d{6,12})(?:\/|$)/) || [])[1];
    return id ? `https://vimeo.com/${id}` : null;
  }
  if (/\.(mp4|webm)$/i.test(u.pathname) && u.href.length <= 500 && !/["'<>\s]/.test(u.href)) return u.href;
  return null;
}

let cache = { mtime: 0, map: {} };
/** Admin-Videos (wird bei Dateiänderung neu geladen). */
export function adminVideos() {
  try {
    const st = fs.statSync(FILE);
    if (st.mtimeMs !== cache.mtime) {
      const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
      const map = {};
      for (const [k, v] of Object.entries(raw)) {
        if (k.startsWith('_')) continue;
        const url = normalizeVideoUrl(v);
        if (url) map[k] = url;
        else console.warn(`videos.json: ungültige URL für ${k} wird ignoriert`);
      }
      cache = { mtime: st.mtimeMs, map };
    }
  } catch (e) {
    if (e.code !== 'ENOENT') console.warn('videos.json konnte nicht gelesen werden:', e.message);
    cache = { mtime: 0, map: {} };
  }
  return cache.map;
}

export function createVideoStore(db) {
  db.exec(`CREATE TABLE IF NOT EXISTS user_videos (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    exercise_id TEXT NOT NULL,
    url TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    PRIMARY KEY (user_id, exercise_id)
  )`);
  return {
    /** { url, source: 'user' | 'admin' } oder null */
    get(userId, exId) {
      const own = db.prepare('SELECT url FROM user_videos WHERE user_id = ? AND exercise_id = ?').get(userId, exId);
      if (own) return { url: own.url, source: 'user' };
      const a = adminVideos()[exId];
      return a ? { url: a, source: 'admin' } : null;
    },
    ownIds(userId) { return new Set(db.prepare('SELECT exercise_id FROM user_videos WHERE user_id = ?').all(userId).map((r) => r.exercise_id)); },
    set(userId, exId, url) {
      db.prepare('INSERT INTO user_videos (user_id, exercise_id, url) VALUES (?, ?, ?) ON CONFLICT(user_id, exercise_id) DO UPDATE SET url = excluded.url').run(userId, exId, url);
    },
    remove(userId, exId) { db.prepare('DELETE FROM user_videos WHERE user_id = ? AND exercise_id = ?').run(userId, exId); },
  };
}
