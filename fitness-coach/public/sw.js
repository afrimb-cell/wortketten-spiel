// Service Worker: komplette App-Shell offline verfügbar.
// Statische Dateien: Netzwerk zuerst (mit Timeout bei schlechtem Empfang), sonst Cache.
// API-Anfragen laufen nicht über den SW – deren Offline-Logik steckt in js/api.js.
const CACHE = 'fc-v9';
const VIEWS = ['auth', 'coach', 'dashboard', 'exercises', 'health', 'insights', 'live', 'nutrition', 'onboarding', 'profile', 'profileForm', 'progress', 'reminders', 'report', 'review', 'scanner', 'training'];
const SHELL = ['/', '/index.html', '/css/app.css', '/js/app.js', '/js/api.js', '/js/ui.js', '/js/charts.js', '/js/figure.js', '/js/machines.js', '/js/config.js', '/js/native.js',
  ...VIEWS.map((v) => `/js/views/${v}.js`), '/manifest.webmanifest', '/icons/icon.svg', '/icons/icon-192.png'];
const TIMEOUT_MS = 3500;

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.startsWith('/api/')) return;
  const isPage = e.request.mode === 'navigate';
  const key = isPage ? '/index.html' : e.request;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const network = fetch(e.request).then((res) => {
      if (res.ok) cache.put(key, res.clone());
      return res;
    });
    // Bei Funkloch nicht ewig warten: nach Timeout aus dem Cache antworten (Netz aktualisiert im Hintergrund weiter)
    network.catch(() => {}); // Fehler wird unten behandelt
    const timeout = new Promise((resolve) => setTimeout(() => resolve(null), TIMEOUT_MS));
    try {
      const res = await Promise.race([network, timeout]);
      if (res) return res;
      const cached = await cache.match(key);
      return cached || await network;
    } catch {
      const cached = await cache.match(key);
      if (cached) return cached;
      if (isPage) return (await cache.match('/index.html')) || Response.error();
      return Response.error();
    }
  })());
});
