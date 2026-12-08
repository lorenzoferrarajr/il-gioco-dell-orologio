// Menu principale: grandi tessere con icona, tocco = la mascotte legge il nome.

export const GAMES = [
  { id: 'esplora', icon: '🔍', title: 'Esplora', ready: true },
  { id: 'che-ore-sono', icon: '❓', title: 'Che ore sono?', ready: true },
  { id: 'muovi', icon: '👆', title: 'Muovi le lancette', ready: true },
  { id: 'giornata', icon: '☀️', title: 'La giornata di Tic', ready: true },
  { id: 'memory', icon: '🃏', title: 'Memory', ready: true },
  { id: 'album', icon: '🏆', title: 'Album', ready: true },
];

export default function menu(stage, ctx) {
  stage.innerHTML = `<div class="menu">${GAMES.map(g => `
    <button class="tile${g.ready ? '' : ' locked'}" data-id="${g.id}">
      <span class="tile-icon">${g.icon}</span>
      <span class="tile-title">${g.title}</span>
      ${g.ready ? '' : '<span class="badge">Presto!</span>'}
    </button>`).join('')}</div>`;

  stage.querySelectorAll('.tile').forEach(btn => btn.addEventListener('click', () => {
    const g = GAMES.find(x => x.id === btn.dataset.id);
    if (g.ready) ctx.go(g.id);
    else ctx.mascot.say(`${g.title}: questo gioco arriva presto!`, { bubble: 'ARRIVA PRESTO!' });
  }));

  if (!ctx.greeted) {
    ctx.greeted = true;
    ctx.mascot.say('Ciao! Sono Tic, il gufo. Impariamo insieme a leggere l\'orologio! Scegli un gioco.',
      { bubble: 'CIAO! SONO TIC!' });
  } else {
    ctx.mascot.say('Scegli un gioco!');
  }
}
