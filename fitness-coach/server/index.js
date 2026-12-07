import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.js';
import { createApi } from './api.js';

const here = path.dirname(fileURLToPath(import.meta.url));

export function createApp(db, opts = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Permissions-Policy', 'camera=(self)');
    res.setHeader('Content-Security-Policy', "default-src 'self'; img-src 'self' data: blob: https:; media-src 'self' https: blob:; frame-src https://www.youtube-nocookie.com https://player.vimeo.com; style-src 'self' 'unsafe-inline'; script-src 'self'; connect-src 'self'");
    next();
  });
  // CORS für die native App (Capacitor lädt die Oberfläche lokal: capacitor://localhost bzw. https://localhost)
  // Die API nutzt Bearer-Tokens statt Cookies, daher sind Anfragen anderer Seiten ohne Token wirkungslos.
  const origins = (process.env.CORS_ORIGINS || 'capacitor://localhost,https://localhost,http://localhost').split(',').map((s) => s.trim()).filter(Boolean);
  app.use('/api', (req, res, next) => {
    const o = req.headers.origin;
    if (o && origins.includes(o)) {
      res.setHeader('Access-Control-Allow-Origin', o);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
      res.setHeader('Access-Control-Expose-Headers', 'Content-Disposition');
      res.setHeader('Access-Control-Max-Age', '86400');
      if (req.method === 'OPTIONS') return res.status(204).end();
    }
    next();
  });
  app.use(express.json({ limit: '1mb' }));
  const api = createApi(db, opts);
  app.locals.reports = api.reports;
  app.use('/api', api);
  app.use('/api', (req, res) => res.status(404).json({ error: 'Nicht gefunden' }));
  const pub = path.join(here, '..', 'public');
  app.use('/vendor/zxing', express.static(path.join(here, '..', 'node_modules', '@zxing', 'library', 'umd'), { maxAge: '7d' }));
  app.use(express.static(pub, { maxAge: 0 }));
  app.get(/^\/(?!api).*/, (req, res) => res.sendFile(path.join(pub, 'index.html')));
  return app;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const db = openDb(process.env.DB_FILE || path.join(here, '..', 'data', 'fitness.db'));
  const port = Number(process.env.PORT) || 3000;
  const app = createApp(db);
  app.listen(port, () => console.log(`Fitness Coach läuft auf http://localhost:${port}`));
  app.locals.reports.start();
}
