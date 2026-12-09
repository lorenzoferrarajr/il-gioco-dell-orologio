// Menu principale: grandi tessere con icona, tocco = la mascotte legge il nome.
// Sotto, il pulsante "Chi gioca?" per scegliere bimbo/bimba e la voce di Tic.
import { LINES, getChild } from '../core/lines.js';
import { VOICES, currentVoice } from '../core/voice.js';

// Icona del Memory: una carta girata con l'orologio e una coperta.
const MEMORY_ICON = `<svg class="svg-icon" viewBox="6 10 88 82" aria-hidden="true">
  <g transform="rotate(12 66 52)">
    <rect x="44" y="18" width="44" height="64" rx="9" fill="#FFB648" stroke="#3A2E4F" stroke-width="4"/>
    <rect x="51" y="25" width="30" height="50" rx="5" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="5 4"/>
    <text x="66" y="61" text-anchor="middle" font-size="30" font-weight="900" fill="#fff" font-family="inherit">?</text>
  </g>
  <g transform="rotate(-10 34 52)">
    <rect x="12" y="18" width="44" height="64" rx="9" fill="#fff" stroke="#3A2E4F" stroke-width="4"/>
    <circle cx="34" cy="50" r="15" fill="#fff" stroke="#3A2E4F" stroke-width="3.5"/>
    <line x1="34" y1="50" x2="34" y2="39" stroke="#2E6BE6" stroke-width="3.5" stroke-linecap="round"/>
    <line x1="34" y1="50" x2="42" y2="50" stroke="#E04B4B" stroke-width="4.5" stroke-linecap="round"/>
    <circle cx="34" cy="50" r="2.5" fill="#3A2E4F"/>
  </g>
</svg>`;

export const GAMES = [
  { id: 'esplora', icon: '🔍', title: 'Esplora', ready: true },
  { id: 'che-ore-sono', icon: '❓', title: 'Che ore sono?', ready: true },
  { id: 'muovi', icon: '👆', title: 'Muovi le lancette', ready: true },
  { id: 'giornata', icon: '☀️', title: 'La giornata di Tic', ready: true },
  { id: 'giorno-notte', icon: '🌗', title: 'Giorno e notte', ready: true },
  { id: 'memory', icon: MEMORY_ICON, title: 'Memory', ready: true },
  { id: 'album', icon: '🏆', title: 'Album', ready: true },
];

export default function menu(stage, ctx) {
  stage.innerHTML = `<div class="menu">${GAMES.map(g => `
    <button class="tile${g.ready ? '' : ' locked'}" data-id="${g.id}">
      <span class="tile-icon">${g.icon}</span>
      <span class="tile-title">${g.title}</span>
      ${g.ready ? '' : '<span class="badge">Presto!</span>'}
    </button>`).join('')}
    <button class="who-btn" aria-label="Chi gioca? Cambia bimbo o bimba e la voce di Tic">
      <span class="who-kid">${{ bimbo: '👦', bimba: '👧' }[getChild()] ?? '🙂'}</span>
      <span>Chi gioca? · voce di ${VOICES.find(v => v.id === currentVoice())?.name ?? ''}</span>
    </button></div>`;

  stage.querySelector('.who-btn').addEventListener('click', () => { ctx.sfx.pop(); ctx.go('profilo'); });

  stage.querySelectorAll('.tile').forEach(btn => btn.addEventListener('click', () => {
    const g = GAMES.find(x => x.id === btn.dataset.id);
    if (g.ready) ctx.go(g.id);
    else ctx.mascot.say(LINES.comingSoon, { bubble: 'ARRIVA PRESTO!' });
  }));

  if (!ctx.greeted) {
    ctx.greeted = true;
    ctx.mascot.say(LINES.menuGreet,
      { bubble: 'CIAO! SONO TIC!' });
  } else {
    ctx.mascot.say(LINES.chooseGame);
  }
}
