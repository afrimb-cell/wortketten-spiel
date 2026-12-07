// Baut die Demo nach dist/: eine Seite, die komplett im Browser läuft (für Tests ohne Server)
import esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const out = path.join(here, 'dist');
const shim = (f) => path.join(here, 'shims', f);
const ALIAS = {
  express: 'express.js', 'node:crypto': 'crypto.js', crypto: 'crypto.js', 'node:sqlite': 'sqlite.js', 'node:fs': 'fs.js', fs: 'fs.js',
  'node:path': 'path.js', path: 'path.js', 'node:url': 'url.js', url: 'url.js', nodemailer: 'nodemailer.js', '@anthropic-ai/sdk': 'anthropic.js',
};

const demoPlugin = {
  name: 'demo-shims',
  setup(b) {
    b.onResolve({ filter: /.*/ }, (a) => {
      if (ALIAS[a.path]) return { path: shim(ALIAS[a.path]) };
      // Die App spricht die API unter einer festen Demo-Adresse an
      if (/(^|\/)config\.js$/.test(a.path) && a.importer.includes(`${path.sep}public${path.sep}js`)) return { path: shim('config.js') };
      return null;
    });
  },
};

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
await esbuild.build({
  entryPoints: [path.join(here, 'main.js')], bundle: true, format: 'iife', platform: 'browser', target: 'es2022',
  outfile: path.join(out, 'app.js'), minify: true, legalComments: 'none', plugins: [demoPlugin], inject: [shim('inject.js')],
  logLevel: 'warning', logOverride: { 'empty-import-meta': 'silent' },
});


const css = fs.readFileSync(path.join(root, 'public', 'css', 'app.css'), 'utf8');
fs.writeFileSync(path.join(out, 'app.css'), `${css}
/* Demo-Hinweis */
.demo-bar{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:6px 12px;padding:8px 14px;padding-top:calc(8px + env(safe-area-inset-top,0px));background:#123d24;color:#d7f5e1;font-size:13px;line-height:1.4;text-align:center}
.demo-bar b{color:#fff}.demo-bar button{font:inherit;font-weight:600;color:#fff;background:transparent;border:1px solid rgba(255,255,255,.35);border-radius:999px;padding:6px 12px;min-height:32px;cursor:pointer}
.demo-bar button:focus-visible{outline:2px solid #22c55e;outline-offset:2px}`);

let html = fs.readFileSync(path.join(root, 'public', 'index.html'), 'utf8');
html = html
  .replace(/<title>[^<]*<\/title>/, `<title>Fitness Coach Demo</title>
  <meta name="claude:search" content="Testversion einer Fitness- und Ernährungs-App auf Deutsch mit Trainingsplan, Live-Training, Übungsbibliothek, Ernährungsplan mit Schweizer Rezepten, Kalorientracker, Fortschrittsdiagrammen und Coach. Dunkles Design mit grünem Akzent, läuft komplett im Browser mit Beispieldaten. Ähnlich wie Fitness-Tracker- und Personal-Trainer-Apps.">`)
  .replace(/\s*<link rel="manifest"[^>]*>/, '')
  .replace(/\s*<link rel="(icon|apple-touch-icon)"[^>]*>/g, '')
  .replace('href="/css/app.css"', 'href="app.css"')
  .replace('<script type="module" src="/js/app.js"></script>', '<script src="app.js"></script>');
fs.writeFileSync(path.join(out, 'index.html'), html);
for (const f of fs.readdirSync(out)) console.log(f.padEnd(24), (fs.statSync(path.join(out, f)).size / 1024).toFixed(0), 'KB');
