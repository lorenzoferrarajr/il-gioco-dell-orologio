// Pezzi comuni ai giochi a quiz: timer sicuri, scelta del livello, stelline, risultati.
import { Clock } from './clock.js';
import { LEVELS, starsFor } from './questions.js';
import { confetti } from './feedback.js';
import { addStars, unlockedCount, STICKERS, STARS_PER_STICKER } from './stickers.js';

export const QUESTIONS_PER_ROUND = 5;

/** Timer e pulizia legati alla vita della schermata. */
export function lifecycle() {
  let alive = true;
  let cleanup = null;
  const timers = new Set();
  return {
    get alive() { return alive; },
    later(fn, ms) {
      const id = setTimeout(() => { timers.delete(id); if (alive) fn(); }, ms);
      timers.add(id);
    },
    wait(ms) { return new Promise(r => this.later(r, ms)); },
    replace(fn) { cleanup?.(); cleanup = fn; },
    dispose() { alive = false; timers.forEach(clearTimeout); cleanup?.(); cleanup = null; },
  };
}

function bestStars(store, gameId) {
  return store.get('stars', {})[gameId] ?? {};
}

function saveStars(store, gameId, level, stars) {
  const all = store.get('stars', {});
  const game = { ...(all[gameId] ?? {}) };
  game[level] = Math.max(game[level] ?? 0, stars);
  store.set('stars', { ...all, [gameId]: game });
}

const starRow = (n, cls = '') => [1, 2, 3].map(k => `<span class="${cls}${k <= n ? ' on' : ''}">★</span>`).join('');

/** Schermata di scelta del livello: un orologino d'esempio per ogni livello. */
export function levelPicker(stage, { store, mascot }, gameId, onPick) {
  const best = bestStars(store, gameId);
  stage.innerHTML = `<div class="levels">${LEVELS.map(l => `
    <button class="level-card" data-level="${l.id}">
      <div class="mini-clock"></div>
      <span class="level-name">${l.name}</span>
      <span class="level-stars">${starRow(best[l.id] ?? 0)}</span>
    </button>`).join('')}</div>`;
  const cards = [...stage.querySelectorAll('.level-card')];
  const clocks = cards.map((card, i) => new Clock(card.querySelector('.mini-clock'), { time: LEVELS[i].example }));
  cards.forEach((card, i) => card.addEventListener('click', () => onPick(LEVELS[i])));
  mascot.say('Scegli un livello!');
  return () => clocks.forEach(c => c.destroy());
}

/** Le 5 stelline in alto: dorata = giusta al primo colpo, grigia = giusta con aiuto. */
export function progressBar(total = QUESTIONS_PER_ROUND) {
  return `<div class="progress">${'<span class="dot"></span>'.repeat(total)}</div>`;
}

export function markProgress(root, index, state) {
  const dots = root.querySelectorAll('.progress .dot');
  dots.forEach((d, i) => d.classList.toggle('current', i === index && state === 'current'));
  if (state !== 'current') dots[index]?.classList.add(state);
}

/** Schermata finale con stelle, coriandoli e pulsanti. */
export function showResults(stage, { store, mascot, sfx }, { gameId, level, score, total, stars: fixedStars, onAgain, onNext, onLevels }) {
  const stars = fixedStars ?? starsFor(score, total);
  saveStars(store, gameId, level.id, stars);
  const { total: wallet, newStickers } = addStars(store, stars);
  const sticker = newStickers.at(-1);
  const toNext = STARS_PER_STICKER - (wallet % STARS_PER_STICKER);
  const albumFull = unlockedCount(wallet) >= STICKERS.length;
  const reward = sticker
    ? `<div class="new-sticker"><span class="sticker-emoji">${sticker.icon}</span><span>Nuovo adesivo!</span></div>`
    : albumFull ? '' : `<div class="next-sticker">🎁 ${'<span class="mini on">★</span>'.repeat(STARS_PER_STICKER - toNext)}${'<span class="mini">★</span>'.repeat(toNext)}</div>`;
  stage.innerHTML = `
    <div class="results">
      <div class="big-stars">${starRow(stars, 'big-star')}</div>
      ${reward}
      <div class="results-actions">
        <button class="big-btn again">🔁 Ancora</button>
        ${onNext ? '<button class="big-btn go next">⏭ Livello dopo</button>' : ''}
        <button class="big-btn levels-btn">🔢 Livelli</button>
      </div>
    </div>`;
  stage.querySelector('.again').addEventListener('click', onAgain);
  stage.querySelector('.next')?.addEventListener('click', onNext);
  stage.querySelector('.levels-btn').addEventListener('click', onLevels);
  confetti();
  sfx.success();
  mascot.cheer();
  const msg = {
    3: 'Tre stelle! Fantastico, tutte giuste!',
    2: 'Due stelle! Molto bene!',
    1: 'Una stella! Ti stai allenando benissimo, riproviamo?',
  }[stars];
  mascot.say(sticker ? `${msg} E hai vinto un nuovo adesivo: ${sticker.name}!` : msg);
}
