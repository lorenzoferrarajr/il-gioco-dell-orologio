// "Giorno e notte": orologio e linea del giorno collegati. Muovendo le lancette il sole e la luna
// attraversano la giornata; toccando la linea (o una tappa) le lancette girano fino a quell'ora.
// Con "Gioca" Tic chiede l'ora delle tappe (colazione, scuola, ...) da mettere sull'orologio.
import { Clock } from '../core/clock.js';
import { setHint } from '../core/questions.js';
import { LINES, praise } from '../core/lines.js';
import { lifecycle, progressBar, markProgress, showResults } from '../core/game-kit.js';
import {
  DAY_MINUTES, EVENTS, PARTS, dayNormalize, partOf, dayTimeSentence, format12, clockDelta,
  sunTimes, isDaytime, skyHeight, eventAt, sunEvent,
} from '../core/dayline.js';

const GAME_ID = 'giorno-notte';
const STEP = 5;
const pct = dm => (dm / DAY_MINUTES) * 100;
const PART_ICON = { notte: '🌙', mattina: '🌅', pomeriggio: '☀️', sera: '🌇' };
const SKY = { night: '#1F2A5C', twilight: '#FFAE7A', day: '#8ED1FF' };

/** Sfondo della linea: notte, alba, giorno, tramonto, notte. */
function skyGradient(sun) {
  const tw = 45; // crepuscolo, in minuti prima e dopo
  const stops = [
    [0, SKY.night], [sun.rise - tw, SKY.night], [sun.rise, SKY.twilight], [sun.rise + tw, SKY.day],
    [sun.set - tw, SKY.day], [sun.set, SKY.twilight], [sun.set + tw, SKY.night], [DAY_MINUTES, SKY.night],
  ];
  return `linear-gradient(90deg, ${stops.map(([t, c]) => `${c} ${pct(t).toFixed(2)}%`).join(', ')})`;
}

/** Stelline sparse (sempre nello stesso posto), visibili solo di notte. */
function starsHTML(sun) {
  let out = '';
  for (let i = 0; i < 40; i++) {
    const t = (i * 211 + 37) % DAY_MINUTES;
    if (isDaytime(t, sun) || Math.abs(t - sun.rise) < 60 || Math.abs(t - sun.set) < 60) continue;
    const top = 8 + ((i * 53) % 55);
    out += `<i class="star" style="left:${pct(t)}%;top:${top}%;animation-delay:${(i % 7) * 0.4}s">✦</i>`;
  }
  return out;
}

function nowMinutes() {
  const d = new Date();
  return Math.round((d.getHours() * 60 + d.getMinutes()) / STEP) * STEP % DAY_MINUTES;
}

export default function giornoNotte(stage, ctx) {
  let cleanup = null;
  const mount = startMode => { cleanup?.(); cleanup = build(stage, ctx, startMode, mount); };
  mount('explore');
  return () => cleanup?.();
}

function build(stage, ctx, startMode, remount) {
  const { mascot, sfx } = ctx;
  const life = lifecycle();
  const sun = sunTimes(new Date());

  let day = nowMinutes();       // minuti del giorno mostrati (anche frazionari durante il trascinamento)
  let clockShown = day % 720;   // ultimo tempo visto sull'orologio, per capire quando si passa le 12
  let spoken = day;             // ultimo orario annunciato, per sentire alba e tramonto
  let moved = 0;                // minuti percorsi da allora: positivi in avanti, negativi all'indietro
  let raf = 0;
  let mode = 'explore';
  let challenge = null;

  stage.innerHTML = `
    <div class="giorno">
      <div class="giorno-top">
        <div class="clock-wrap"></div>
        <div class="giorno-side"></div>
      </div>
      <div class="dayline">
        <div class="sky" style="background:${skyGradient(sun)}">
          ${starsHTML(sun)}
          ${PARTS.map(p => `<span class="part-label" style="left:${pct(p.from)}%;width:${pct(p.to - p.from)}%">${p.label}</span>`).join('')}
          ${EVENTS.map(e => `<i class="event-mark" style="left:${pct(e.time)}%"></i>`).join('')}
          ${Array.from({ length: 23 }, (_, i) => `<i class="hour-tick${(i + 1) % 6 ? '' : ' major'}" style="left:${pct((i + 1) * 60)}%"></i>`).join('')}
          <div class="cursor"><span class="body"></span><span class="knob"></span></div>
        </div>
        <div class="hours">${Array.from({ length: 9 }, (_, i) => `<span style="left:${pct(i * 180)}%">${(i * 3) % 12 || 12}</span>`).join('')}</div>
        <div class="events">${EVENTS.map((e, i) => `
          <button class="event${i % 2 ? ' low' : ''}" data-id="${e.id}" style="left:${pct(e.time)}%" aria-label="${dayTimeSentence(e.time)}">
            <span class="event-icon">${e.icon}</span><span class="event-time">${format12(e.time)}</span>
          </button>`).join('')}</div>
      </div>
    </div>`;

  const root = stage.querySelector('.giorno');
  const side = stage.querySelector('.giorno-side');
  const sky = stage.querySelector('.sky');
  const cursor = stage.querySelector('.cursor');
  const body = stage.querySelector('.cursor .body');
  const eventBtns = [...stage.querySelectorAll('.event')];

  const clock = new Clock(stage.querySelector('.clock-wrap'), {
    interactive: true,
    step: STEP,
    time: day,
    onGrab: () => { cancelAnimationFrame(raf); mascot.hush(); },
    onTick: () => sfx.tick(),
    onInput: t => { followClock(t); },
    onChange: t => { followClock(t); day = Math.round(day); if (mode === 'explore') announce(); },
  });

  /** Le lancette si sono mosse: la giornata va avanti o indietro dello stesso tanto. */
  function followClock(t) {
    const d = clockDelta(clockShown, t);
    moved += d;
    day = dayNormalize(day + d);
    clockShown = t;
    render();
  }

  function setDay(dm) {
    moved += dm - day; // la linea non fa il giro: da 8:20 a 7:00 si torna indietro
    day = dayNormalize(dm);
    clockShown = day % 720;
    clock.setTime(clockShown);
    render();
  }

  function render() {
    const daytime = isDaytime(day, sun);
    cursor.style.left = pct(day) + '%';
    body.textContent = daytime ? '☀️' : '🌙';
    body.style.bottom = `calc(${(skyHeight(day, sun) * 62).toFixed(1)}% + 4px)`;
    root.classList.toggle('is-night', !daytime);
    const ev = eventAt(day);
    eventBtns.forEach(b => b.classList.toggle('now', b.dataset.id === ev?.id));
    const part = side.querySelector('.part');
    if (part) {
      const p = partOf(day);
      part.textContent = `${PART_ICON[p.id]} ${p.label}`;
      part.dataset.part = p.id;
    }
  }

  /** Tic dice l'ora del giorno, la tappa se c'è, e se nel frattempo il sole è sorto o tramontato. */
  function announce(extra = '') {
    const sentence = dayTimeSentence(day);
    const parts = [sentence + '.'];
    const sunNews = sunEvent(spoken, moved, sun);
    if (sunNews) parts.push(LINES[sunNews]);
    const ev = eventAt(day);
    if (ev) parts.push(ev.now);
    if (extra) parts.push(extra);
    spoken = day;
    moved = 0;
    return mascot.say(parts.join(' '), { bubble: ev ? ev.now : sentence + '!' });
  }

  /** Le lancette girano fino a "target": si vede passare il tempo sulla linea. */
  function travelTo(target) {
    cancelAnimationFrame(raf);
    const from = day, d = target - from;
    if (Math.abs(d) < 0.5) { setDay(target); return Promise.resolve(); }
    const dur = Math.min(2200, 400 + Math.abs(d) * 1.6);
    return new Promise(resolve => {
      const t0 = performance.now();
      const frame = now => {
        const k = Math.min(1, (now - t0) / dur);
        const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
        setDay(from + d * e);
        if (k < 1) raf = requestAnimationFrame(frame);
        else { setDay(target); resolve(); }
      };
      raf = requestAnimationFrame(frame);
    });
  }

  // --- trascinare il dito sulla linea del giorno ---
  let drag = null;
  const dayFromX = x => {
    const r = sky.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (x - r.left) / r.width));
    return Math.min(DAY_MINUTES - STEP, Math.round((f * DAY_MINUTES) / STEP) * STEP);
  };
  sky.addEventListener('pointerdown', e => {
    if (mode !== 'explore') return;
    e.preventDefault();
    cancelAnimationFrame(raf);
    mascot.hush();
    drag = { id: e.pointerId, hour: Math.floor(day / 60) };
    try { sky.setPointerCapture(e.pointerId); } catch { /* ignore */ }
    sky.classList.add('dragging');
    setDay(dayFromX(e.clientX));
  });
  sky.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    setDay(dayFromX(e.clientX));
    const h = Math.floor(day / 60);
    if (h !== drag.hour) { drag.hour = h; sfx.tick(); }
  });
  const endDrag = e => {
    if (!drag || e.pointerId !== drag.id) return;
    drag = null;
    sky.classList.remove('dragging');
    announce();
  };
  sky.addEventListener('pointerup', endDrag);
  sky.addEventListener('pointercancel', endDrag);

  eventBtns.forEach(b => b.addEventListener('click', async () => {
    if (mode !== 'explore') return;
    const ev = EVENTS.find(e => e.id === b.dataset.id);
    sfx.pop();
    mascot.hush();
    await travelTo(ev.time);
    if (life.alive && mode === 'explore') announce();
  }));

  // --- pannello di lato: esplorazione ---
  function showExplore() {
    mode = 'explore';
    challenge = null;
    root.classList.remove('playing');
    clock.setGhost(null);
    side.innerHTML = `
      <div class="part"></div>
      <button class="big-btn say">🔊 Che ore sono?</button>
      <button class="big-btn now-btn">📍 Adesso</button>
      <button class="big-btn go play">🎯 Gioca</button>`;
    side.querySelector('.say').addEventListener('click', () => announce());
    side.querySelector('.now-btn').addEventListener('click', async () => {
      sfx.pop();
      mascot.hush();
      await travelTo(nowMinutes());
      if (life.alive) announce();
    });
    side.querySelector('.play').addEventListener('click', () => { sfx.pop(); startChallenge(); });
    render();
  }

  // --- gioco: metti l'ora delle tappe, una dopo l'altra ---
  function startChallenge() {
    mode = 'challenge';
    root.classList.add('playing');
    challenge = { index: 0, score: 0, attempts: 0, busy: false };
    side.innerHTML = `
      ${progressBar(EVENTS.length)}
      <div class="part"></div>
      <div class="target-card">
        <button class="speak-btn" aria-label="Ascolta">🔊</button>
        <span class="target-icon"></span>
      </div>
      <button class="big-btn go done-btn">✔ Fatto!</button>
      <button class="big-btn stop-btn">✖ Basta</button>`;
    side.querySelector('.speak-btn').addEventListener('click', () => mascot.say(EVENTS[challenge.index].ask));
    side.querySelector('.stop-btn').addEventListener('click', () => { sfx.pop(); mascot.hush(); showExplore(); });
    side.querySelector('.done-btn').addEventListener('click', check);
    ask();
  }

  function ask() {
    const ev = EVENTS[challenge.index];
    challenge.attempts = 0;
    challenge.busy = false;
    clock.setGhost(null);
    markProgress(side, challenge.index, 'current');
    side.querySelector('.target-icon').textContent = ev.icon;
    eventBtns.forEach(b => b.classList.toggle('asked', b.dataset.id === ev.id));
    render();
    mascot.say(ev.ask);
  }

  async function check() {
    const c = challenge;
    if (!c || c.busy) return;
    const ev = EVENTS[c.index];
    const t = Math.round(day);
    if (t !== ev.time) {
      c.attempts++;
      sfx.oops();
      if (t % 720 === ev.time % 720) {
        // Lancette giuste ma 12 ore prima o dopo: le lancette trasparenti non aiuterebbero.
        mascot.say(LINES.wrongHalf, { bubble: 'GIRA ANCORA LA LANCETTA CORTA!' });
        return;
      }
      const hint = setHint(ev.time % 720, t % 720);
      if (c.attempts >= 2) {
        clock.setGhost(ev.time % 720);
        mascot.say(`${hint} ${LINES.ghostHelp}`);
      } else {
        mascot.say(hint);
      }
      return;
    }
    c.busy = true;
    clock.setGhost(null);
    sfx.success();
    mascot.cheer();
    const firstTry = c.attempts === 0;
    if (firstTry) c.score++;
    markProgress(side, c.index, firstTry ? 'star' : 'done');
    spoken = day;
    moved = 0;
    await Promise.all([mascot.say(`${praise()} ${dayTimeSentence(day)}. ${ev.now}`, { bubble: ev.now }), life.wait(1500)]);
    await life.wait(300);
    if (!life.alive || challenge !== c) return;
    c.index++;
    if (c.index < EVENTS.length) ask();
    else finish();
  }

  function finish() {
    const { score } = challenge;
    mode = 'results';
    life.replace(null);
    showResults(stage, ctx, {
      gameId: GAME_ID, level: { id: 1 }, score, total: EVENTS.length,
      onAgain: () => remount('challenge'),
      onNext: null,
      onLevels: () => remount('explore'),
      levelsLabel: '🌗 Esplora',
    });
  }

  life.replace(() => { cancelAnimationFrame(raf); clock.destroy(); });
  if (startMode === 'challenge') startChallenge();
  else {
    showExplore();
    mascot.say(LINES.daylineIntro, { bubble: 'MUOVI LE LANCETTE!' });
  }
  return () => life.dispose();
}
