// Sintesi vocale italiana (Web Speech API).
// Su iPad la voce parte solo se il primo "speak" avviene dentro un tocco dell'utente:
// per questo c'è il pulsante GIOCA iniziale che chiama unlock().

const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
const PREFERRED = ['Alice', 'Federica', 'Paola', 'Emma', 'Luca'];
let voice = null;
let current = null; // riferimento tenuto vivo: Safari a volte perde gli eventi se l'utterance viene raccolta

function pickVoice() {
  if (!synth) return;
  const it = synth.getVoices().filter(v => (v.lang || '').toLowerCase().replace('_', '-').startsWith('it'));
  voice = PREFERRED.map(n => it.find(v => v.name.includes(n))).find(Boolean) || it[0] || null;
}

if (synth) {
  pickVoice();
  synth.addEventListener?.('voiceschanged', pickVoice);
}

export const available = !!synth;

/** Da chiamare dentro un gestore di tocco. */
export function unlock() {
  if (!synth) return;
  const u = new SpeechSynthesisUtterance(' ');
  u.volume = 0;
  u.lang = 'it-IT';
  synth.speak(u);
}

export function cancel() {
  synth?.cancel();
}

/** Pronuncia il testo; la Promise si risolve a fine frase (o dopo un timeout di sicurezza). */
export function speak(text, { rate = 0.95, pitch = 1.15 } = {}) {
  return new Promise(resolve => {
    if (!synth) return resolve();
    synth.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'it-IT';
    if (voice) u.voice = voice;
    u.rate = rate;
    u.pitch = pitch;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (current === u) current = null;
      resolve();
    };
    const timer = setTimeout(finish, 2000 + text.length * 110);
    u.onend = finish;
    u.onerror = finish;
    current = u;
    synth.speak(u);
  });
}
