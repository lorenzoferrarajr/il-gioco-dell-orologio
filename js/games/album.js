// Album degli adesivi vinti con le stelle.
import { LINES, stickerName, albumCount, albumFull } from '../core/lines.js';
import { STICKERS, STARS_PER_STICKER, unlockedCount, walletStars } from '../core/stickers.js';

export default function album(stage, { store, mascot, sfx }) {
  const stars = walletStars(store);
  const unlocked = unlockedCount(stars);
  const toNext = STARS_PER_STICKER - (stars % STARS_PER_STICKER);

  stage.innerHTML = `
    <div class="album">
      <div class="album-grid">${STICKERS.map((s, i) => i < unlocked
        ? `<button class="sticker" data-i="${i}">${s.icon}</button>`
        : '<button class="sticker locked">?</button>').join('')}
      </div>
      ${unlocked < STICKERS.length
        ? `<div class="next-sticker">🎁 ${'<span class="mini on">★</span>'.repeat(STARS_PER_STICKER - toNext)}${'<span class="mini">★</span>'.repeat(toNext)}</div>`
        : ''}
    </div>`;

  stage.querySelectorAll('.sticker').forEach(b => b.addEventListener('click', () => {
    if (b.classList.contains('locked')) {
      mascot.say(LINES.albumLocked, { bubble: 'GIOCA PER SCOPRIRLO!' });
      return;
    }
    sfx.pop();
    b.classList.remove('wiggle');
    void b.offsetWidth;
    b.classList.add('wiggle');
    mascot.say(stickerName(STICKERS[+b.dataset.i].name));
  }));

  if (unlocked === 0) mascot.say(LINES.albumEmpty, { bubble: 'OGNI 3 STELLE UN ADESIVO!' });
  else if (unlocked === STICKERS.length) mascot.say(albumFull());
  else if (unlocked === 1) mascot.say(LINES.albumOne);
  else mascot.say(albumCount(unlocked));
}
