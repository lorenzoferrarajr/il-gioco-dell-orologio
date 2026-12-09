// Menu principale: grandi tessere con icona, tocco = la mascotte legge il nome.
// Sotto, il pulsante "Chi gioca?" per scegliere bimbo/bimba e la voce di Tic.
import { LINES, getChild } from '../core/lines.js';
import { VOICES, currentVoice } from '../core/voice.js';

export const GAMES = [
  { id: 'esplora', icon: '🔍', title: 'Esplora', ready: true },
  { id: 'che-ore-sono', icon: '❓', title: 'Che ore sono?', ready: true },
  { id: 'muovi', icon: '👆', title: 'Muovi le lancette', ready: true },
  { id: 'giornata', icon: '☀️', title: 'La giornata di Tic', ready: true },
  { id: 'giorno-notte', icon: '🌗', title: 'Giorno e notte', ready: true },
  { id: 'memory', icon: '🃏', title: 'Memory', ready: true },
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
