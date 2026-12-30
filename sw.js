// Bump VERSION whenever any file changes.
const VERSION = 'mate-v9';
const ASSETS = ['./', 'index.html', 'app.css', 'app.js', 'explain.js', 'engine.js', 'coach.js', 'coach-worker.js', 'speech.js',
  'manifest.webmanifest', 'icon.svg', 'icon-192.png', 'icon-512.png', 'puzzles.json',
  'vendor/chess.js', 'vendor/pieces.svg', 'vendor/web-llm.js',
  'vendor/stockfish-19-lite-single.js', 'vendor/stockfish-19-lite-single.wasm',
  'vendor/nunito-latin-600-normal.woff2', 'vendor/nunito-latin-800-normal.woff2', 'vendor/nunito-latin-900-normal.woff2'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // Only remove our own old versions: the downloaded AI model lives in other caches.
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('mate-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { cacheName: VERSION, ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
