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

const ROUTES = {
  '': { screen: menu, title: "Il gioco dell'orologio" },
  esplora: { screen: esplora, title: 'Esplora' },
  'che-ore-sono': { screen: cheOreSono, title: 'Che ore sono?' },
  muovi: { screen: muoviLancette, title: 'Muovi le lancette' },
  giornata: { screen: giornata, title: 'La giornata di Tic' },
  album: { screen: album, title: 'Album degli adesivi' },
};

const stage = document.getElementById('stage');
const title = document.getElementById('title');
const home = document.getElementById('home');
const mascot = new Mascot(document.getElementById('mascot'));

const ctx = {
  mascot, sfx, store, greeted: false,
  go: id => { location.hash = id ? '#/' + id : '#/'; },
};

let cleanup = null;

function route() {
  const name = location.hash.replace('#', '').replace('/', '');
  const r = ROUTES[name] ?? ROUTES[''];
  cleanup?.();
  stage.replaceChildren();
  stage.dataset.screen = name || 'menu';
  title.textContent = r.title;
  home.hidden = r === ROUTES[''];
  cleanup = r.screen(stage, ctx) ?? null;
}

home.addEventListener('click', () => { sfx.pop(); ctx.go(''); });

document.getElementById('start-owl').innerHTML = owlSVG();
document.getElementById('start-btn').addEventListener('click', () => {
  // Siamo dentro un tocco: è il momento di sbloccare voce e audio su iPad.
  voice.unlock();
  sfx.unlock();
  document.getElementById('start').remove();
  window.addEventListener('hashchange', route);
  route();
}, { once: true });

// iPad: niente zoom con due dita o doppio tocco.
document.addEventListener('gesturestart', e => e.preventDefault());
document.addEventListener('dblclick', e => e.preventDefault());
