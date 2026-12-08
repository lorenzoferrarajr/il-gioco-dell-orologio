// Tic, il gufo che parla: fumetto in stampatello + voce.
import * as voice from './voice.js';
import { LINES } from './lines.js';

export function owlSVG() {
  return `
<svg class="owl" viewBox="0 0 200 230" aria-hidden="true">
  <g class="owl-body">
    <path d="M40 62 L50 14 L80 46 Z" fill="#A85F2C"/>
    <path d="M160 62 L150 14 L120 46 Z" fill="#A85F2C"/>
    <ellipse class="wing wing-l" cx="30" cy="140" rx="18" ry="46" fill="#A85F2C"/>
    <ellipse class="wing wing-r" cx="170" cy="140" rx="18" ry="46" fill="#A85F2C"/>
    <ellipse cx="100" cy="125" rx="78" ry="92" fill="#C9773A"/>
    <ellipse cx="100" cy="160" rx="52" ry="55" fill="#F6D7A7"/>
    <circle cx="100" cy="165" r="30" fill="#fff" stroke="#3A2E4F" stroke-width="4"/>
    <line x1="100" y1="165" x2="100" y2="144" stroke="#2E6BE6" stroke-width="4" stroke-linecap="round"/>
    <line x1="100" y1="165" x2="114" y2="165" stroke="#E04B4B" stroke-width="6" stroke-linecap="round"/>
    <circle cx="100" cy="165" r="4" fill="#3A2E4F"/>
    <circle cx="70" cy="82" r="31" fill="#F6D7A7"/>
    <circle cx="130" cy="82" r="31" fill="#F6D7A7"/>
    <g class="eyes">
      <circle cx="70" cy="82" r="22" fill="#fff"/>
      <circle cx="130" cy="82" r="22" fill="#fff"/>
      <circle cx="74" cy="84" r="11" fill="#2B2238"/>
      <circle cx="126" cy="84" r="11" fill="#2B2238"/>
      <circle cx="78" cy="79" r="4" fill="#fff"/>
      <circle cx="130" cy="79" r="4" fill="#fff"/>
    </g>
    <path class="beak-bottom" d="M92 112 L108 112 L100 125 Z" fill="#E08E0B"/>
    <path class="beak-top" d="M87 103 L113 103 L100 119 Z" fill="#F5A623"/>
    <g fill="#F5A623"><ellipse cx="78" cy="216" rx="15" ry="7"/><ellipse cx="122" cy="216" rx="15" ry="7"/></g>
  </g>
</svg>`;
}

export class Mascot {
  constructor(root) {
    this.root = root;
    this.seq = 0;
    this.last = null;
    root.innerHTML = `
      <div class="bubble" hidden><p></p></div>
      <button class="owl-btn" aria-label="Tic, ripeti">${owlSVG()}</button>`;
    this.bubble = root.querySelector('.bubble');
    this.text = root.querySelector('.bubble p');
    root.querySelector('.owl-btn').addEventListener('click', () => {
      if (this.last) this.say(this.last.text, this.last.opts);
      else this.say(LINES.hello);
    });
  }

  /** Parla e mostra il fumetto. opts.bubble: testo diverso (più corto) per il fumetto. */
  say(text, opts = {}) {
    this.last = { text, opts };
    this.text.textContent = opts.bubble ?? text;
    this.bubble.hidden = false;
    this.bubble.classList.remove('pop');
    void this.bubble.offsetWidth; // riavvia l'animazione
    this.bubble.classList.add('pop');
    const id = ++this.seq;
    this.root.classList.add('talking');
    return voice.speak(text).then(() => {
      if (id === this.seq) this.root.classList.remove('talking');
    });
  }

  hideBubble() {
    this.bubble.hidden = true;
  }

  hush() {
    this.seq++;
    voice.cancel();
    this.root.classList.remove('talking');
  }

  cheer() {
    this.root.classList.remove('happy');
    void this.root.offsetWidth;
    this.root.classList.add('happy');
  }
}
