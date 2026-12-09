// Service worker: il gioco funziona anche senza connessione, una volta aperto la prima volta.
// I file del gioco (ASSETS) stanno in una cache per versione e si servono sempre da lì: la pagina vede
// una versione intera, mai file vecchi e nuovi mescolati. VERSION è l'impronta di tutti quei file:
// se ne cambia uno cambia anche sw.js, il browser installa la nuova versione e la pagina si ricarica
// in un momento tranquillo (vedi js/core/update.js).
// Dopo aver cambiato un file del gioco: node tools/versione.mjs (npm test lo ricorda).
// Aggiungendo file nuovi va aggiornata la lista ASSETS (un test lo controlla).
// Le clip delle voci (assets/voci/*/*.mp3) stanno in una cache a parte, che resta tra una versione e l'altra:
// la pagina scarica in sottofondo quelle della voce scelta. Non cambiano mai: si servono dalla cache.
// Se si rigenerano le clip con un audio diverso, cambiare VOICES_CACHE.

const VERSION = '4eebc1a37996';
const CACHE = 'orologio-' + VERSION;
const VOICES_CACHE = 'orologio-voci';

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
  './js/core/update.js',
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
  // cache: 'reload' salta la cache HTTP (GitHub Pages la tiene 10 minuti): si scarica davvero la nuova versione.
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(ASSETS.map(url => new Request(url, { cache: 'reload' })))));
  self.skipWaiting();
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const old = (await caches.keys()).filter(k => k.startsWith('orologio-') && k !== CACHE && k !== VOICES_CACHE);
    const voices = await caches.open(VOICES_CACHE);
    for (const name of old) {
      // Le versioni vecchie tenevano anche le clip: si spostano, così non si riscaricano.
      const cache = await caches.open(name);
      for (const req of await cache.keys()) {
        if (isClip(new URL(req.url))) await voices.put(req, await cache.match(req));
      }
      await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

const isClip = url => url.pathname.includes('/assets/voci/') && url.pathname.endsWith('.mp3');

self.addEventListener('fetch', event => {
  const req = event.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  if (isClip(url)) {
    // Si scarica e si salva sempre il file intero (senza Range), poi si risponde alla richiesta.
    event.respondWith(caches.match(url.href).then(cached => cached || fetch(url.href).then(res => {
      if (res.ok) {
        const copy = res.clone();
        event.waitUntil(caches.open(VOICES_CACHE).then(cache => cache.put(url.href, copy)));
      }
      return res;
    })).then(res => withRange(req, res)));
    return;
  }
  // I file del gioco: dalla cache di questa versione; quello che non c'è, dalla rete.
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(req, { ignoreSearch: true })) || fetch(req);
  })());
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
