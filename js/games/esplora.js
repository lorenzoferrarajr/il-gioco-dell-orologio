// Gioco libero: si muovono le lancette e Tic dice l'ora.
import { Clock } from '../core/clock.js';
import { fromHM, toHM, snap, formatDigital, randomTime } from '../core/time.js';
import { timeSentence } from '../core/speech-it.js';

const STEPS = [
  { step: 60, label: 'Ore' },
  { step: 30, label: "Mezz'ore" },
  { step: 15, label: 'Quarti' },
  { step: 5, label: '5 minuti' },
  { step: 1, label: '1 minuto' },
];

const TOGGLES = [
  { key: 'ring', label: 'Numeri dei minuti' },
  { key: 'sweep', label: 'Spicchio blu' },
  { key: 'digital', label: 'Ora digitale' },
];

export default function esplora(stage, { mascot, sfx, store }) {
  const opts = store.get('esplora', { step: 60, ring: false, sweep: false, digital: false, time: fromHM(3, 0) });

  stage.innerHTML = `
    <div class="esplora">
      <div class="clock-area">
        <div class="clock-wrap"></div>
        <div class="digital" hidden></div>
      </div>
      <div class="controls">
        <div class="row">
          <button class="big-btn say">🔊 Che ore sono?</button>
          <button class="big-btn random">🎲 A caso</button>
        </div>
        <div class="group">
          <span class="group-label">Salti</span>
          <div class="row">${STEPS.map(s => `<button class="chip" data-step="${s.step}">${s.label}</button>`).join('')}</div>
        </div>
        <div class="group">
          <span class="group-label">Aiutini</span>
          <div class="row">${TOGGLES.map(t => `<button class="chip" data-toggle="${t.key}">${t.label}</button>`).join('')}</div>
        </div>
      </div>
    </div>`;

  const digital = stage.querySelector('.digital');
  const save = () => store.set('esplora', opts);

  const tell = t => {
    const { h, m } = toHM(t);
    const s = timeSentence(h, m);
    return mascot.say(s, { bubble: s + '!' });
  };

  const clock = new Clock(stage.querySelector('.clock-wrap'), {
    interactive: true,
    time: snap(opts.time, opts.step),
    onGrab: () => mascot.hush(),
    onTick: () => sfx.tick(),
    onInput: t => { digital.textContent = formatDigital(snap(t, opts.step)); },
    onChange: t => {
      opts.time = t;
      save();
      digital.textContent = formatDigital(t);
      tell(t);
    },
  });

  const refresh = () => {
    clock.setOptions({ step: opts.step, showMinuteRing: opts.ring, showSweep: opts.sweep });
    digital.hidden = !opts.digital;
    digital.textContent = formatDigital(clock.time);
    stage.querySelectorAll('[data-step]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.step === opts.step));
    stage.querySelectorAll('[data-toggle]').forEach(b => b.setAttribute('aria-pressed', !!opts[b.dataset.toggle]));
  };
  refresh();

  stage.querySelector('.say').addEventListener('click', () => tell(clock.time));

  stage.querySelector('.random').addEventListener('click', async () => {
    sfx.pop();
    await clock.setTime(randomTime(opts.step, clock.time), { animate: true });
    opts.time = clock.time;
    save();
    refresh();
    tell(clock.time);
  });

  stage.querySelectorAll('[data-step]').forEach(b => b.addEventListener('click', async () => {
    opts.step = +b.dataset.step;
    sfx.pop();
    refresh();
    await clock.setTime(snap(clock.time, opts.step), { animate: true });
    opts.time = clock.time;
    save();
    refresh();
  }));

  stage.querySelectorAll('[data-toggle]').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.toggle;
    opts[k] = !opts[k];
    sfx.pop();
    save();
    refresh();
  }));

  mascot.say(
    'Muovi le lancette con il dito! La lancetta corta e rossa segna le ore. La lancetta lunga e blu segna i minuti.',
    { bubble: 'MUOVI LE LANCETTE CON IL DITO!' });

  return () => clock.destroy();
}
