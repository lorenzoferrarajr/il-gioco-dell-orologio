// Service worker: il gioco funziona anche senza connessione, una volta aperto la prima volta.
// Strategia "stale-while-revalidate": risponde subito dalla cache e aggiorna in sottofondo,
// quindi le nuove versioni arrivano al lancio successivo.
// Aggiungendo file nuovi va aggiornata la lista ASSETS (un test lo controlla).
// Le clip delle voci (assets/voci/*/*.mp3) non sono in ASSETS: la pagina scarica in sottofondo quelle
// della voce scelta e qui finiscono in cache. Non cambiano mai: si servono dalla cache senza riscaricarle.
// Se si rigenerano le clip con un audio diverso, cambiare CACHE.

const CACHE = 'orologio-v4';

const ASSETS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './assets/icon-180.png',
  './assets/icon-512.png',
  './assets/icon.svg',
  './assets/voci/frasi.json',
  './css/main.css',
  './js/core/clips.js',
  './js/core/clock.js',
  './js/core/day.js',
  './js/core/dayline.js',
  './js/core/feedback.js',
  './js/core/game-kit.js',
  './js/core/lines.js',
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
  './js/games/giorno-notte.js',
  './js/games/memory.js',
  './js/games/menu.js',
  './js/games/muovi-lancette.js',
  './js/games/profilo.js',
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
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.includes('/assets/voci/') && url.pathname.endsWith('.mp3')) {
    // Si scarica e si salva sempre il file intero (senza Range), poi si risponde alla richiesta.
    event.respondWith(caches.match(url.href).then(cached => cached || fetch(url.href).then(res => {
      if (res.ok) {
        const copy = res.clone();
        event.waitUntil(caches.open(CACHE).then(cache => cache.put(url.href, copy)));
      }
      return res;
    })).then(res => withRange(req, res)));
    return;
  }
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

// Safari chiede l'audio a pezzi ("Range: bytes=0-1") e vuole una risposta 206.
async function withRange(req, res) {
  const range = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || '');
  if (!range || res.status !== 200) return res;
  const buf = await res.arrayBuffer();
  const size = buf.byteLength;
  let start, end;
  if (range[1] === '') { start = Math.max(0, size - Number(range[2])); end = size - 1; }
  else { start = Number(range[1]); end = range[2] === '' ? size - 1 : Math.min(Number(range[2]), size - 1); }
  return new Response(buf.slice(start, end + 1), {
    status: 206,
    headers: {
      'Content-Type': res.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${size}`,
      'Content-Length': String(end - start + 1),
      'Accept-Ranges': 'bytes',
    },
  });
}
