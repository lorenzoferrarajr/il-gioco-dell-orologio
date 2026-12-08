// Gioco "Muovi le lancette": Tic dice un orario, il bambino lo mette sull'orologio.
import { Clock } from '../core/clock.js';
import { toHM, randomTime } from '../core/time.js';
import { timePhrase, timeSentence } from '../core/speech-it.js';
import { LEVELS, makeTargets, setHint } from '../core/questions.js';
import { PRAISE, pick } from '../core/feedback.js';
import { lifecycle, levelPicker, progressBar, markProgress, showResults, QUESTIONS_PER_ROUND } from '../core/game-kit.js';

const GAME_ID = 'muovi';

export default function muoviLancette(stage, ctx) {
  const { mascot, sfx } = ctx;
  const life = lifecycle();

  function showLevels() {
    life.replace(levelPicker(stage, ctx, GAME_ID, startRound));
  }

  function startRound(level) {
    const total = QUESTIONS_PER_ROUND;
    const targets = makeTargets(level.step, total);
    let index = 0, score = 0;
    let target = 0, attempts = 0, busy = false;

    stage.innerHTML = `
      <div class="quiz">
        ${progressBar(total)}
        <div class="quiz-body">
          <div class="clock-wrap"></div>
          <div class="side">
            <div class="target-card">
              <button class="speak-btn" aria-label="Ascolta">🔊</button>
              <span class="target-text"></span>
            </div>
            <button class="big-btn go done-btn">✔ Fatto!</button>
          </div>
        </div>
      </div>`;
    const targetText = stage.querySelector('.target-text');
    const clock = new Clock(stage.querySelector('.clock-wrap'), {
      interactive: true,
      step: level.step,
      showMinuteRing: level.ring,
      onGrab: () => mascot.hush(),
      onTick: () => sfx.tick(),
    });
    life.replace(() => clock.destroy());

    const instruction = () => {
      const { h, m } = toHM(target);
      return `Fammi vedere ${timePhrase(h, m)}!`;
    };

    stage.querySelector('.speak-btn').addEventListener('click', () => mascot.say(instruction()));

    stage.querySelector('.done-btn').addEventListener('click', async () => {
      if (busy) return;
      if (clock.time !== target) {
        attempts++;
        sfx.oops();
        const hint = setHint(target, clock.time);
        if (attempts >= 2) {
          clock.setGhost(target);
          mascot.say(`${hint} Ti aiuto io: segui le lancette trasparenti!`);
        } else {
          mascot.say(hint);
        }
        return;
      }
      busy = true;
      clock.setGhost(null);
      sfx.success();
      mascot.cheer();
      const firstTry = attempts === 0;
      if (firstTry) score++;
      markProgress(stage, index, firstTry ? 'star' : 'done');
      const { h, m } = toHM(target);
      await Promise.all([mascot.say(`${pick(PRAISE)} ${timeSentence(h, m)}!`), life.wait(1500)]);
      await life.wait(300);
      if (!life.alive) return;
      index++;
      if (index < total) ask();
      else finish();
    });

    function ask() {
      target = targets[index];
      attempts = 0;
      busy = false;
      markProgress(stage, index, 'current');
      clock.setGhost(null);
      clock.setTime(randomTime(level.step, target), { animate: index > 0 });
      const { h, m } = toHM(target);
      targetText.textContent = timePhrase(h, m);
      mascot.say(instruction());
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
