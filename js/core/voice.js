// Sintesi vocale italiana (Web Speech API).
// Su iPad la voce parte solo se il primo "speak" avviene dentro un tocco dell'utente:
// per questo c'è il pulsante GIOCA iniziale che chiama unlock().

const synth = typeof window !== 'undefined' ? window.speechSynthesis : null;
const PREFERRED = ['Alice', 'Federica', 'Paola', 'Emma', 'Luca'];
let voice = null;
let preferredName = null;
let defaultRate = 0.95;
let current = null; // riferimento tenuto vivo: Safari a volte perde gli eventi se l'utterance viene raccolta

const isItalian = v => (v.lang || '').toLowerCase().replace('_', '-').startsWith('it');

/** Voci italiane disponibili sul dispositivo (su iPad possono arrivare dopo qualche istante). */
export function italianVoices() {
  return synth ? synth.getVoices().filter(isItalian) : [];
}

function pickVoice() {
  if (!synth) return;
  const it = italianVoices();
  voice = (preferredName && it.find(v => v.name === preferredName))
    || PREFERRED.map(n => it.find(v => v.name.includes(n))).find(Boolean) || it[0] || null;
}

export function currentVoiceName() {
  return voice?.name ?? null;
}

/** Impostazioni dal pannello genitori. */
export function configure({ voiceName, rate } = {}) {
  if (voiceName !== undefined) preferredName = voiceName || null;
  if (rate) defaultRate = rate;
  pickVoice();
}

export function onVoicesChanged(cb) {
  synth?.addEventListener?.('voiceschanged', cb);
  return () => synth?.removeEventListener?.('voiceschanged', cb);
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
export function speak(text, { rate = defaultRate, pitch = 1.15 } = {}) {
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
