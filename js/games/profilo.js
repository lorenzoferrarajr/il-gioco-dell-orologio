// "Chi gioca?": si sceglie bimbo o bimba (le lodi di Tic diventano "Bravo!" o "Brava!")
// e la voce di Tic (Beatrice o Lorenzo). Si apre da sola al primo avvio e dal menu.
import { owlSVG } from '../core/mascot.js';
import { LINES, hiChild } from '../core/lines.js';
import * as voice from '../core/voice.js';
import { loadSettings, saveSettings } from '../core/settings.js';

const KIDS = [
  { id: 'bimbo', icon: '👦', label: 'Bimbo' },
  { id: 'bimba', icon: '👧', label: 'Bimba' },
];

export default function profilo(stage, { store, mascot, sfx, go }) {
  const settings = loadSettings(store);

  stage.innerHTML = `
    <div class="profile">
      <section class="pick">
        <h2>Chi gioca?</h2>
        <div class="pick-row">${KIDS.map(k => `
          <button class="pick-card" data-child="${k.id}">
            <span class="pick-icon">${k.icon}</span><span class="pick-name">${k.label}</span>
          </button>`).join('')}
        </div>
      </section>
      <section class="pick">
        <h2>La voce di Tic</h2>
        <div class="pick-row">${voice.VOICES.map(v => `
          <button class="pick-card" data-voice="${v.id}">
            <span class="pick-owl owl-${v.id}">${owlSVG()}</span><span class="pick-name">${v.name}</span>
            <span class="pick-sub">🔊 Ascolta</span>
          </button>`).join('')}
        </div>
      </section>
      <button class="big-btn go done-btn">✔ Fatto!</button>
    </div>`;

  const done = stage.querySelector('.done-btn');
  const refresh = () => {
    stage.querySelectorAll('[data-child]').forEach(b => b.setAttribute('aria-pressed', b.dataset.child === settings.child));
    stage.querySelectorAll('[data-voice]').forEach(b => b.setAttribute('aria-pressed', b.dataset.voice === settings.voice));
    done.disabled = !settings.child;
  };
  refresh();

  stage.querySelectorAll('[data-child]').forEach(b => b.addEventListener('click', () => {
    const first = !settings.child;
    settings.child = b.dataset.child;
    saveSettings(store, settings);
    sfx.pop();
    refresh();
    mascot.say(first ? `${hiChild(settings.child)} ${LINES.chooseVoice}` : hiChild(settings.child));
  }));

  stage.querySelectorAll('[data-voice]').forEach(b => b.addEventListener('click', () => {
    settings.voice = b.dataset.voice;
    saveSettings(store, settings);
    sfx.pop();
    refresh();
    mascot.say(LINES.voiceSample);
    voice.prefetch(settings.voice);
  }));

  done.addEventListener('click', () => {
    if (!settings.child) return;
    sfx.pop();
    go('');
  });

  mascot.say(LINES.whoPlays, { bubble: 'CHI GIOCA?' });
}
