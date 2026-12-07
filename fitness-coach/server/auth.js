// Benutzerkonten & Sitzungen: scrypt-Passworthashes, zufällige Tokens (nur Hash wird gespeichert)
import crypto from 'node:crypto';

const SESSION_DAYS = 60;

export function hashPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString('base64')}$${hash.toString('base64')}`;
}

export function verifyPassword(pw, stored) {
  const [alg, saltB64, hashB64] = String(stored).split('$');
  if (alg !== 'scrypt') return false;
  const expected = Buffer.from(hashB64, 'base64');
  const actual = crypto.scryptSync(pw, Buffer.from(saltB64, 'base64'), expected.length, { N: 16384, r: 8, p: 1 });
  return crypto.timingSafeEqual(expected, actual);
}

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
export const tokenHash = sha256;

export function createSession(db, userId, device = null) {
  const token = crypto.randomBytes(32).toString('base64url');
  const expires = new Date(Date.now() + SESSION_DAYS * 864e5).toISOString();
  db.prepare('INSERT INTO sessions (token_hash, user_id, expires_at, device) VALUES (?, ?, ?, ?)').run(sha256(token), userId, expires, device);
  return { token, expires };
}

export function destroySession(db, token) {
  db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(sha256(token));
}

function tokenFrom(req) {
  const h = req.headers.authorization || '';
  if (h.startsWith('Bearer ')) return h.slice(7).trim();
  return null;
}

export function authMiddleware(db) {
  return (req, res, next) => {
    const token = tokenFrom(req);
    if (!token) return res.status(401).json({ error: 'Nicht angemeldet' });
    const row = db.prepare(`SELECT s.user_id, s.expires_at, u.email, u.name FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?`).get(sha256(token));
    if (!row || new Date(row.expires_at) < new Date()) return res.status(401).json({ error: 'Sitzung abgelaufen – bitte erneut anmelden' });
    req.user = { id: row.user_id, email: row.email, name: row.name };
    req.token = token;
    next();
  };
}

// Einfache Begrenzung von Login-Versuchen pro IP
const attempts = new Map();
export function loginRateLimit(req, res, next) {
  const key = req.ip || 'x';
  const now = Date.now();
  const a = (attempts.get(key) || []).filter((t) => now - t < 15 * 60e3);
  if (a.length >= 20) return res.status(429).json({ error: 'Zu viele Versuche. Bitte in 15 Minuten erneut probieren.' });
  a.push(now);
  attempts.set(key, a);
  next();
}

export function validEmail(e) {
  return typeof e === 'string' && e.length <= 200 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);
}
