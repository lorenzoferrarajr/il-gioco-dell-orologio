// Gioco "Memory": coppie orologio ↔ ora scritta. Le carte con la scritta vengono lette da Tic.
import { Clock } from '../core/clock.js';
import { toHM } from '../core/time.js';
import { timePhrase, timeSentence } from '../core/speech-it.js';
import { LEVELS, makeTargets, shuffle, memoryStars } from '../core/questions.js';
import { PRAISE, pick } from '../core/feedback.js';
import { lifecycle, levelPicker, showResults } from '../core/game-kit.js';

const GAME_ID = 'memory';

export default function memory(stage, ctx) {
  const { mascot, sfx } = ctx;
  const life = lifecycle();

  function showLevels() {
    life.replace(levelPicker(stage, ctx, GAME_ID, startRound));
  }

  function startRound(level) {
    const pairs = level.id <= 2 ? 4 : 6;
    const cards = shuffle(makeTargets(level.step, pairs).flatMap(t => [{ t, kind: 'clock' }, { t, kind: 'text' }]));
    let open = [], matched = 0, mistakes = 0, locked = false;

    stage.innerHTML = `<div class="memory-board">${cards.map((c, i) => `
      <button class="mcard" data-i="${i}" aria-label="Carta">
        <div class="mcard-inner">
          <div class="mcard-back">?</div>
          <div class="mcard-face ${c.kind}"></div>
        </div>
      </button>`).join('')}</div>`;

    const clocks = [];
    const els = [...stage.querySelectorAll('.mcard')];
    els.forEach((el, i) => {
      const c = cards[i];
      c.el = el;
      const face = el.querySelector('.mcard-face');
      if (c.kind === 'clock') clocks.push(new Clock(face, { time: c.t, showMinuteRing: level.ring }));
      else {
        const { h, m } = toHM(c.t);
        face.textContent = timePhrase(h, m);
      }
      el.addEventListener('click', () => flip(c));
    });
    life.replace(() => clocks.forEach(c => c.destroy()));

    function flip(c) {
      if (locked || c.done || open.includes(c)) return;
      c.el.classList.add('flipped');
      sfx.pop();
      const { h, m } = toHM(c.t);
      if (c.kind === 'text') mascot.say(timePhrase(h, m));
      open.push(c);
      if (open.length < 2) return;

      const [a, b] = open;
      open = [];
      if (a.t === b.t) {
        a.done = b.done = true;
        a.el.classList.add('matched');
        b.el.classList.add('matched');
        matched++;
        sfx.success();
        mascot.cheer();
        mascot.say(`${pick(PRAISE)} ${timeSentence(h, m)}!`);
        if (matched === pairs) life.later(finish, 1800);
      } else {
        mistakes++;
        locked = true;
        life.later(() => {
          a.el.classList.remove('flipped');
          b.el.classList.remove('flipped');
          locked = false;
        }, 1400);
      }
    }

    function finish() {
      life.replace(null);
      const next = LEVELS.find(l => l.id === level.id + 1);
      showResults(stage, ctx, {
        gameId: GAME_ID, level, stars: memoryStars(pairs, mistakes),
        onAgain: () => startRound(level),
        onNext: next ? () => startRound(next) : null,
        onLevels: showLevels,
      });
    }

    mascot.say("Trova le coppie: ogni orologio con la sua ora!", { bubble: 'TROVA LE COPPIE!' });
  }

  showLevels();
  return () => life.dispose();
}
