// Piccoli effetti sonori generati con Web Audio (nessun file da scaricare).
// Nota: su iPad Web Audio rispetta l'interruttore silenzioso.

let ctx = null;
let enabled = true;

export function setEnabled(on) { enabled = !!on; }

export function unlock() {
  try {
    ctx ??= new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const b = ctx.createBuffer(1, 1, 22050);
    const s = ctx.createBufferSource();
    s.buffer = b;
    s.connect(ctx.destination);
    s.start(0);
  } catch { /* audio non disponibile */ }
}

function beep(freq, dur, { type = 'sine', gain = 0.15, at = 0 } = {}) {
  if (!ctx || !enabled) return;
  const t = ctx.currentTime + at;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.value = freq;
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ctx.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const tick = () => beep(1600, 0.035, { type: 'triangle', gain: 0.12 });
export const pop = () => beep(660, 0.12, { gain: 0.18 });
/** Suono gentile per "riprova" (niente buzzer). */
export const oops = () => { beep(392, 0.14, { gain: 0.12 }); beep(330, 0.2, { gain: 0.12, at: 0.12 }); };
export const success = () => [523, 659, 784, 1047].forEach((f, i) => beep(f, 0.18, { at: i * 0.09 }));
