// Gioco "La mia giornata": Tic racconta cosa fa e a che ora; si sceglie l'orologio giusto.
import { Clock } from '../core/clock.js';
import { normalize, toHM } from '../core/time.js';
import { timeSentence } from '../core/speech-it.js';
import { LEVELS, makeChoices, readHint } from '../core/questions.js';
import { makeDay, atPhrase, sky } from '../core/day.js';
import { PRAISE, pick } from '../core/feedback.js';
import { lifecycle, levelPicker, progressBar, markProgress, showResults, QUESTIONS_PER_ROUND } from '../core/game-kit.js';

const GAME_ID = 'giornata';

export default function giornata(stage, ctx) {
  const { mascot, sfx } = ctx;
  const life = lifecycle();

  function showLevels() {
    life.replace(levelPicker(stage, ctx, GAME_ID, startRound));
  }

  function startRound(level) {
    const total = QUESTIONS_PER_ROUND;
    const day = makeDay(level.step, total);
    let index = 0, score = 0;
    let clocks = [];

    stage.innerHTML = `
      <div class="quiz">
        ${progressBar(total)}
        <div class="day-body">
          <div class="scene">
            <span class="scene-icon"></span>
            <div class="scene-text"><span class="scene-name"></span><span class="scene-time"></span></div>
            <button class="speak-btn" aria-label="Ascolta">🔊</button>
          </div>
          <div class="clock-choices"></div>
        </div>
      </div>`;
    const scene = stage.querySelector('.scene');
    const choicesEl = stage.querySelector('.clock-choices');
    const destroyClocks = () => { clocks.forEach(c => c.destroy()); clocks = []; };
    life.replace(destroyClocks);

    const tell = (prefix = '') => {
      const { activity, time } = day[index];
      return mascot.say(`${prefix}${activity.sentence} ${atPhrase(time)}. Trova l'orologio giusto!`,
        { bubble: "TROVA L'OROLOGIO GIUSTO!" });
    };
    scene.querySelector('.speak-btn').addEventListener('click', () => tell());

    function ask() {
      const { activity, time } = day[index];
      const target = normalize(time);
      let firstTry = true, done = false;
      markProgress(stage, index, 'current');
      scene.className = 'scene sky-' + sky(time);
      scene.querySelector('.scene-icon').textContent = activity.icon;
      scene.querySelector('.scene-name').textContent = activity.name;
      scene.querySelector('.scene-time').textContent = atPhrase(time);

      destroyClocks();
      choicesEl.replaceChildren();
      for (const t of makeChoices(target, level.step)) {
        const btn = document.createElement('button');
        btn.className = 'clock-choice';
        btn.setAttribute('aria-label', 'Orologio');
        choicesEl.append(btn);
        clocks.push(new Clock(btn, { time: t, showMinuteRing: level.ring }));
        btn.addEventListener('click', async () => {
          if (done || btn.classList.contains('wrong')) return;
          if (t !== target) {
            firstTry = false;
            btn.classList.add('wrong');
            sfx.oops();
            mascot.say(readHint(target, t));
            return;
          }
          done = true;
          btn.classList.add('right');
          sfx.success();
          mascot.cheer();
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
      }
      tell(index === 0 ? 'Ecco la giornata di Tic! ' : '');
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
