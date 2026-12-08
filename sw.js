// Service worker: il gioco funziona anche senza connessione, una volta aperto la prima volta.
// Strategia "stale-while-revalidate": risponde subito dalla cache e aggiorna in sottofondo,
// quindi le nuove versioni arrivano al lancio successivo.
// Aggiungendo file nuovi va aggiornata la lista ASSETS (un test lo controlla).

const CACHE = 'orologio-v2';

const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icon-180.png',
  './assets/icon-512.png',
  './assets/icon.svg',
  './css/main.css',
  './js/core/clock.js',
  './js/core/day.js',
  './js/core/feedback.js',
  './js/core/game-kit.js',
  './js/core/mascot.js',
  './js/core/questions.js',
  './js/core/settings.js',
  './js/core/sfx.js',
  './js/core/speech-it.js',
  './js/core/stickers.js',
  './js/core/store.js',
  './js/core/time.js',
  './js/core/voice.js',
  './js/games/album.js',
  './js/games/che-ore-sono.js',
  './js/games/esplora.js',
  './js/games/genitori.js',
  './js/games/giornata.js',
  './js/games/memory.js',
  './js/games/menu.js',
  './js/games/muovi-lancette.js',
  './js/main.js',
];

self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS)));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const network = caches.open(CACHE).then(cache =>
    fetch(req).then(res => {
      if (res.ok) cache.put(req, res.clone());
      return res;
    }));
  event.waitUntil(network.catch(() => {}));
  event.respondWith(
    caches.match(req, { ignoreSearch: true }).then(cached => cached || network),
  );
});
