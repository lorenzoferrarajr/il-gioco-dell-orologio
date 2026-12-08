// Pannello genitori: voce, suoni, progressi. Si apre tenendo premuto l'ingranaggio.
import * as voice from '../core/voice.js';
import { RATES, loadSettings, saveSettings } from '../core/settings.js';
import { LEVELS } from '../core/questions.js';
import { STICKERS, unlockedCount, walletStars } from '../core/stickers.js';
import { GAMES } from './menu.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export default function genitori(stage, { store, mascot }) {
  mascot.hush();
  mascot.hideBubble();
  const settings = loadSettings(store);
  const quizGames = GAMES.filter(g => ['che-ore-sono', 'muovi', 'giornata', 'memory'].includes(g.id));

  function render() {
    const stars = store.get('stars', {});
    const wallet = walletStars(store);
    stage.innerHTML = `
      <div class="parents">
        <section class="card">
          <h2>Voce di Tic</h2>
          <label class="field">Voce
            <select class="voice-select"></select>
          </label>
          <div class="row">${RATES.map(r => `<button class="chip" data-rate="${r.value}" aria-pressed="${r.value === settings.rate}">${r.label}</button>`).join('')}</div>
          <div class="row"><button class="big-btn test-voice">🔊 Prova la voce</button></div>
          <p class="note">Su iPad si possono scaricare voci migliori in Impostazioni → Accessibilità → Contenuto letto ad alta voce → Voci → Italiano.
          Le voci "Migliorata" o "Premium" sono molto più naturali.</p>
        </section>

        <section class="card">
          <h2>Suoni</h2>
          <div class="row">
            <button class="chip" data-sfx="1" aria-pressed="${settings.sfx}">Effetti sonori accesi</button>
            <button class="chip" data-sfx="0" aria-pressed="${!settings.sfx}">Spenti</button>
          </div>
          <p class="note">Gli effetti sonori non si sentono se l'iPad è in modalità silenziosa; la voce di Tic sì.</p>
        </section>

        <section class="card">
          <h2>Progressi</h2>
          <table class="progress-table">
            <tr><th></th>${LEVELS.map(l => `<th>${l.name}</th>`).join('')}</tr>
            ${quizGames.map(g => `<tr><th>${g.icon} ${g.title}</th>${LEVELS.map(l => {
              const n = stars[g.id]?.[l.id] ?? 0;
              return `<td>${n ? '★'.repeat(n) : '–'}</td>`;
            }).join('')}</tr>`).join('')}
          </table>
          <p>Stelle guadagnate in tutto: <b>${wallet}</b> · Adesivi: <b>${unlockedCount(wallet)} / ${STICKERS.length}</b></p>
          <div class="row"><button class="big-btn danger reset">🗑 Azzera i progressi</button></div>
        </section>

        <section class="card">
          <h2>Consigli</h2>
          <ul class="note">
            <li>Partite da <b>Esplora</b> con i salti "Ore": fate girare le lancette e ascoltate Tic.</li>
            <li>Poi i quiz al livello <b>Ore</b>; passate al livello dopo quando arrivano 3 stelle senza fatica.</li>
            <li>Sessioni brevi (10 minuti) e spesso funzionano meglio di sessioni lunghe.</li>
            <li>Collegate il gioco alla vita reale: "Che ore sono sull'orologio della cucina?"</li>
          </ul>
        </section>
      </div>`;
    fillVoices();
    bind();
  }

  function fillVoices() {
    const sel = stage.querySelector('.voice-select');
    if (!sel) return;
    const voices = voice.italianVoices();
    const current = settings.voiceName || '';
    sel.innerHTML = `<option value="">Automatica${voice.currentVoiceName() && !current ? ' (' + esc(voice.currentVoiceName()) + ')' : ''}</option>`
      + voices.map(v => `<option value="${esc(v.name)}"${v.name === current ? ' selected' : ''}>${esc(v.name)}</option>`).join('');
    if (!voices.length) sel.innerHTML += '<option disabled>Nessuna voce italiana trovata</option>';
  }

  function bind() {
    stage.querySelector('.voice-select').addEventListener('change', e => {
      settings.voiceName = e.target.value;
      saveSettings(store, settings);
      voice.speak('Ciao! Sono Tic, il gufo.');
    });
    stage.querySelectorAll('[data-rate]').forEach(b => b.addEventListener('click', () => {
      settings.rate = +b.dataset.rate;
      saveSettings(store, settings);
      stage.querySelectorAll('[data-rate]').forEach(x => x.setAttribute('aria-pressed', x === b));
      voice.speak('Sono le tre e mezza.');
    }));
    stage.querySelector('.test-voice').addEventListener('click', () => voice.speak('Ciao! Sono Tic, il gufo. Sono le quattro meno un quarto.'));
    stage.querySelectorAll('[data-sfx]').forEach(b => b.addEventListener('click', () => {
      settings.sfx = b.dataset.sfx === '1';
      saveSettings(store, settings);
      stage.querySelectorAll('[data-sfx]').forEach(x => x.setAttribute('aria-pressed', x === b));
    }));
    const reset = stage.querySelector('.reset');
    let armed = null;
    reset.addEventListener('click', () => {
      if (!armed) {
        reset.textContent = 'Tocca di nuovo per confermare';
        armed = setTimeout(() => { armed = null; reset.textContent = '🗑 Azzera i progressi'; }, 4000);
        return;
      }
      clearTimeout(armed);
      store.set('stars', {});
      store.set('wallet', { stars: 0 });
      render();
    });
  }

  const offVoices = voice.onVoicesChanged(fillVoices);
  render();
  return () => offVoices();
}
