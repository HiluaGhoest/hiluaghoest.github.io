// Bump VERSION whenever any file changes.
const VERSION = 'knightwise-v79';
const ASSETS = ['./', 'CREDITS.txt', 'privacy.html', 'app.js', 'base.css', 'board.js', 'effects.css', 'game.css', 'rewards.css', 'screens.css', 'settings.js', 'style.css', 'places.js', 'shards.js', 'collections.js', 'finishes.js', 'motion.js', 'acts.js', 'cardfx.js', 'cardfx.css', 'textures.js','intro.js', 'blocks.js', 'art.js', 'chess.js', 'effects.js', 'engine.js', 'explain.js', 'icon-192.png', 'icon-512.png', 'icon.svg', 'index.html', 'looks.js', 'manifest.webmanifest', 'nunito-latin-600-normal.woff2', 'nunito-latin-800-normal.woff2', 'nunito-latin-900-normal.woff2', 'persona.js', 'modes.js', 'extras.js', 'haptics.js', 'economy.js', 'features.css', 'picker.js', 'pieces.js', 'queens.js', 'progress.js', 'puzzles.json', 'rewards.js', 'screens.js', 'sound.js', 'speech.js', 'stockfish-19-lite-single.js', 'stockfish-19-lite-single.wasm', 'style.js', 'swap.js', 'trails.js', 'finishers.js', 'perf.js', 'explain-words.js', 'i18n.js', 'lang-pt.js', 'coaches-pt.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(ASSETS.map(u => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  // Only remove our own old versions.
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => /^(mate|knightwise)-/.test(k) && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.match(e.request, { cacheName: VERSION, ignoreSearch: true }).then(hit => hit || fetch(e.request)));
});
