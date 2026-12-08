// Gioco "Che ore sono?": si legge l'orologio e si sceglie tra 3 risposte.
import { Clock } from '../core/clock.js';
import { toHM } from '../core/time.js';
import { timePhrase, timeSentence } from '../core/speech-it.js';
import { LEVELS, makeTargets, makeChoices, readHint } from '../core/questions.js';
import { PRAISE, pick } from '../core/feedback.js';
import { lifecycle, levelPicker, progressBar, markProgress, showResults, QUESTIONS_PER_ROUND } from '../core/game-kit.js';

const GAME_ID = 'che-ore-sono';

export default function cheOreSono(stage, ctx) {
  const { mascot, sfx } = ctx;
  const life = lifecycle();

  function showLevels() {
    life.replace(levelPicker(stage, ctx, GAME_ID, startRound));
  }

  function startRound(level) {
    const total = QUESTIONS_PER_ROUND;
    const targets = makeTargets(level.step, total);
    let index = 0, score = 0;

    stage.innerHTML = `
      <div class="quiz">
        ${progressBar(total)}
        <div class="quiz-body">
          <div class="clock-wrap"></div>
          <div class="answers"></div>
        </div>
      </div>`;
    const answersEl = stage.querySelector('.answers');
    const clock = new Clock(stage.querySelector('.clock-wrap'), { showMinuteRing: level.ring, time: targets[0] });
    life.replace(() => clock.destroy());

    function ask() {
      const target = targets[index];
      let firstTry = true, done = false;
      markProgress(stage, index, 'current');
      clock.setTime(target, { animate: index > 0 });

      answersEl.innerHTML = makeChoices(target, level.step).map(t => {
        const { h, m } = toHM(t);
        return `<div class="answer" data-t="${t}">
          <button class="speak-btn" aria-label="Ascolta">🔊</button>
          <button class="answer-btn">${timePhrase(h, m)}</button>
        </div>`;
      }).join('');

      answersEl.querySelectorAll('.answer').forEach(row => {
        const t = +row.dataset.t;
        const { h, m } = toHM(t);
        row.querySelector('.speak-btn').addEventListener('click', () => mascot.say(timePhrase(h, m)));
        row.querySelector('.answer-btn').addEventListener('click', async () => {
          if (done || row.classList.contains('wrong')) return;
          if (t !== target) {
            firstTry = false;
            row.classList.add('wrong');
            sfx.oops();
            mascot.say(readHint(target, t));
            return;
          }
          done = true;
          row.classList.add('right');
          sfx.success();
          mascot.cheer();
          if (firstTry) score++;
          markProgress(stage, index, firstTry ? 'star' : 'done');
          await Promise.all([mascot.say(`${pick(PRAISE)} ${timeSentence(h, m)}!`), life.wait(1500)]);
          await life.wait(300);
          if (!life.alive) return;
          index++;
          if (index < total) ask();
          else finish();
        });
      });

      mascot.say('Che ore sono?');
    }

    function finish() {
      life.replace(null);
      const next = LEVELS.find(l => l.id === level.id + 1);
      showResults(stage, ctx, {
        gameId: GAME_ID, level, score, total,
        onAgain: () => startRound(level),
        onNext: next ? () => startRound(next) : null,
        onLevels: showLevels,
      });
    }

    ask();
  }

  showLevels();
  return () => life.dispose();
}
