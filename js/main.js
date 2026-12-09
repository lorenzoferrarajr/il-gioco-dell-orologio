import { Mascot, owlSVG } from './core/mascot.js';
import * as voice from './core/voice.js';
import * as sfx from './core/sfx.js';
import { store } from './core/store.js';
import menu from './games/menu.js';
import esplora from './games/esplora.js';
import cheOreSono from './games/che-ore-sono.js';
import muoviLancette from './games/muovi-lancette.js';
import giornata from './games/giornata.js';
import album from './games/album.js';
import memory from './games/memory.js';
import giornoNotte from './games/giorno-notte.js';
import genitori from './games/genitori.js';
import profilo from './games/profilo.js';
import { loadSettings, applySettings } from './core/settings.js';
import { setupUpdates, reloadIfSafe, justUpdated } from './core/update.js';

const ROUTES = {
  '': { screen: menu, title: "Il gioco dell'orologio" },
  esplora: { screen: esplora, title: 'Esplora' },
  'che-ore-sono': { screen: cheOreSono, title: 'Che ore sono?' },
  muovi: { screen: muoviLancette, title: 'Muovi le lancette' },
  giornata: { screen: giornata, title: 'La giornata di Tic' },
  memory: { screen: memory, title: 'Memory' },
  'giorno-notte': { screen: giornoNotte, title: 'Giorno e notte' },
  album: { screen: album, title: 'Album degli adesivi' },
  genitori: { screen: genitori, title: 'Per i genitori' },
  profilo: { screen: profilo, title: 'Chi gioca?' },
};

const stage = document.getElementById('stage');
const title = document.getElementById('title');
const home = document.getElementById('home');
const parents = document.getElementById('parents');
const mascot = new Mascot(document.getElementById('mascot'));

const ctx = {
  mascot, sfx, store, greeted: false,
  go: id => { location.hash = id ? '#/' + id : '#/'; },
};

let cleanup = null;
let onMenu = false;

function route() {
  const name = location.hash.replace('#', '').replace('/', '');
  const r = ROUTES[name] ?? ROUTES[''];
  onMenu = r === ROUTES[''];
  if (onMenu) reloadIfSafe(); // c'era una nuova versione in attesa: si torna al menu, è il momento buono
  cleanup?.();
  stage.replaceChildren();
  stage.dataset.screen = name || 'menu';
  title.textContent = r.title;
  home.hidden = r === ROUTES[''];
  parents.hidden = r === ROUTES.genitori;
  cleanup = r.screen(stage, ctx) ?? null;
}

home.addEventListener('click', () => { sfx.pop(); ctx.go(''); });

applySettings(loadSettings(store));

// Pannello genitori: bisogna tenere premuto l'ingranaggio per 1,5 secondi (un tocco veloce non basta).
let holdTimer = null;
const stopHold = () => { clearTimeout(holdTimer); holdTimer = null; parents.classList.remove('holding'); };
parents.addEventListener('pointerdown', e => {
  e.preventDefault();
  parents.classList.add('holding');
  holdTimer = setTimeout(() => { stopHold(); ctx.go('genitori'); }, 1500);
});
['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => parents.addEventListener(ev, stopHold));
parents.addEventListener('contextmenu', e => e.preventDefault());

// Offline e aggiornamenti automatici (solo su https, cioè su GitHub Pages: in locale la cache darebbe
// fastidio durante lo sviluppo; per provarli in locale aprire http://localhost:8000/?sw).
const started = () => !document.getElementById('start');
if ('serviceWorker' in navigator && (location.protocol === 'https:' || new URLSearchParams(location.search).has('sw'))) {
  setupUpdates(() => !started() || onMenu);
}
if (justUpdated()) document.getElementById('start-btn').insertAdjacentHTML('beforebegin', '<p class="updated">✨ Novità!</p>');

document.getElementById('start-owl').innerHTML = owlSVG();
document.getElementById('start-btn').addEventListener('click', () => {
  // Siamo dentro un tocco: è il momento di sbloccare voce e audio su iPad.
  voice.unlock();
  sfx.unlock();
  document.getElementById('start').remove();
  window.addEventListener('hashchange', route);
  // Primo avvio: prima si sceglie chi gioca e la voce di Tic.
  if (!loadSettings(store).child && location.hash !== '#/genitori') history.replaceState(null, '', '#/profilo');
  route();
  // Scarica in sottofondo le frasi della voce scelta, per giocare anche offline.
  setTimeout(() => voice.prefetch(), 3000);
}, { once: true });

// iPad: niente zoom con due dita o doppio tocco.
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault());
