// Baut den Web-Teil für die native App: kopiert public/ nach www/, trägt die Server-Adresse ein
// und ergänzt eine Content-Security-Policy (in der App gibt es keinen Server, der Header setzt).
//
//   APP_URL=https://fit.example.ch npm run build:web
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const pub = path.resolve(root, '..', 'public');
const out = path.join(root, 'www');
const zxing = path.resolve(root, '..', 'node_modules', '@zxing', 'library', 'umd');

const apiUrl = (process.env.APP_URL || '').replace(/\/+$/, '');
let origin;
try {
  const u = new URL(apiUrl);
  if (u.protocol !== 'https:' && !['localhost', '127.0.0.1', '10.0.2.2'].includes(u.hostname)) throw new Error('https erforderlich');
  origin = u.origin;
} catch (e) {
  console.error(`Bitte APP_URL auf die Adresse deines Servers setzen, z. B. APP_URL=https://fit.example.ch npm run build:web (${e.message})`);
  process.exit(1);
}

fs.rmSync(out, { recursive: true, force: true });
fs.cpSync(pub, out, { recursive: true, filter: (src) => !src.endsWith(`${path.sep}sw.js`) });
if (!fs.existsSync(zxing)) {
  console.error('ZXing fehlt – bitte zuerst im Hauptordner "npm install" ausführen.');
  process.exit(1);
}
fs.mkdirSync(path.join(out, 'vendor', 'zxing'), { recursive: true });
fs.cpSync(zxing, path.join(out, 'vendor', 'zxing'), { recursive: true });

const appId = JSON.parse(fs.readFileSync(path.join(root, 'capacitor.config.json'), 'utf8')).appId;
fs.writeFileSync(path.join(out, 'js', 'config.js'),
  `// Automatisch erzeugt von native/scripts/build-web.mjs\nexport const API_BASE = ${JSON.stringify(origin)};\nexport const APP_ID = ${JSON.stringify(appId)};\n`);

const csp = [
  "default-src 'self'", `connect-src 'self' ${origin}`, "img-src 'self' data: blob: https:", "media-src 'self' https: blob:",
  'frame-src https://www.youtube-nocookie.com https://player.vimeo.com', "style-src 'self' 'unsafe-inline'", "script-src 'self'",
].join('; ');
const indexFile = path.join(out, 'index.html');
const html = fs.readFileSync(indexFile, 'utf8')
  .replace('<meta charset="utf-8">', `<meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="${csp}">`)
  .replace(/\s*<link rel="manifest"[^>]*>/, '');
fs.writeFileSync(indexFile, html);

console.log(`www/ erstellt – API: ${origin}`);
