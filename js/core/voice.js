// La voce di Tic: clip MP3 registrate con Amazon Polly (voci Beatrice e Lorenzo).
// Ogni testo viene diviso in frasi e ogni frase ha la sua clip (vedi clips.js e lines.js).
// Se una clip manca (frase nuova non ancora generata, file non raggiungibile) quella frase
// viene detta dalla sintesi vocale del dispositivo, così Tic non resta mai muto.
// Su iPad l'audio parte solo se il primo "play" avviene dentro un tocco: per questo
// c'è il pulsante GIOCA iniziale che chiama unlock().
import { segments, clipKey, clipId } from './clips.js';

export const VOICES = [
  { id: 'beatrice', name: 'Beatrice' },
  { id: 'lorenzo', name: 'Lorenzo' },
];

const BASE = './assets/voci/';
const NORMAL_RATE = 0.95; // "Normale" nel pannello genitori = velocità originale delle clip

const hasWindow = typeof window !== 'undefined';
const synth = hasWindow ? window.speechSynthesis : null;
const audio = hasWindow && typeof Audio !== 'undefined' ? new Audio() : null;
if (audio) audio.preload = 'auto';

let voiceId = VOICES[0].id;
let rate = NORMAL_RATE;
let token = 0; // ogni speak/cancel lo incrementa: le frasi di un discorso interrotto non partono più
let stopCurrent = null;
let current = null; // utterance tenuta viva: Safari a volte perde gli eventi se viene raccolta

let known = new Set();
const ready = hasWindow
  ? fetch(BASE + 'frasi.json').then(r => r.json()).then(j => { known = new Set(Object.keys(j)); }).catch(() => {})
  : Promise.resolve();

export const available = !!(audio || synth);

export function configure({ voice, rate: r } = {}) {
  if (VOICES.some(v => v.id === voice)) voiceId = voice;
  if (r) rate = r;
}

export const currentVoice = () => voiceId;

/** Da chiamare dentro un gestore di tocco: sblocca l'elemento audio e la sintesi vocale. */
export function unlock() {
  if (audio) {
    audio.src = SILENCE;
    audio.play().catch(() => {});
  }
  if (synth) {
    const u = new SpeechSynthesisUtterance(' ');
    u.volume = 0;
    u.lang = 'it-IT';
    synth.speak(u);
  }
}

export function cancel() {
  token++;
  stopCurrent?.();
  audio?.pause();
  synth?.cancel();
}

/** Pronuncia il testo; la Promise si risolve a fine discorso (o quando viene interrotto). */
export async function speak(text, { voice = voiceId } = {}) {
  cancel();
  const my = token;
  await ready;
  for (const seg of segments(text)) {
    if (my !== token) return;
    const id = clipId(clipKey(seg));
    if (audio && known.has(id) && await playClip(`${BASE}${voice}/${id}.mp3`)) continue;
    if (my !== token) return;
    await tts(seg);
  }
}

/** true se la clip è stata suonata (o interrotta), false se non si è potuta suonare. */
function playClip(url) {
  return new Promise(resolve => {
    let done = false;
    const finish = ok => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      audio.onended = audio.onerror = null;
      stopCurrent = null;
      resolve(ok);
    };
    const timer = setTimeout(() => finish(true), 20000);
    stopCurrent = () => finish(true);
    audio.onended = () => finish(true);
    audio.onerror = () => finish(false);
    audio.src = url;
    audio.playbackRate = rate / NORMAL_RATE;
    audio.play().catch(() => finish(false));
  });
}

/** Ripiego: sintesi vocale del dispositivo. */
function tts(text) {
  return new Promise(resolve => {
    if (!synth) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'it-IT';
    const it = synth.getVoices().find(v => (v.lang || '').toLowerCase().replace('_', '-').startsWith('it'));
    if (it) u.voice = it;
    u.rate = rate;
    u.pitch = 1.15;
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (current === u) current = null;
      stopCurrent = null;
      resolve();
    };
    const timer = setTimeout(finish, 2000 + text.length * 110);
    u.onend = u.onerror = finish;
    stopCurrent = finish;
    current = u;
    synth.speak(u);
  });
}

/**
 * Scarica in sottofondo tutte le clip della voce scelta, così il service worker le mette in cache
 * e il gioco parla anche offline. Solo se c'è il service worker (cioè su GitHub Pages).
 */
export async function prefetch(voice = voiceId) {
  if (!hasWindow || !navigator.serviceWorker?.controller || !window.caches) return;
  await ready;
  const urls = [...known].map(id => `${BASE}${voice}/${id}.mp3`);
  const worker = async () => {
    while (urls.length) {
      const url = urls.pop();
      try {
        if (!(await caches.match(url))) await fetch(url);
      } catch { /* offline: si riprova al prossimo avvio */ }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
}

// 0,1 secondi di silenzio (WAV 8 kHz), per sbloccare l'audio su iPad.
const SILENCE = (() => {
  if (!hasWindow) return '';
  const n = 800, bytes = new Uint8Array(44 + n);
  const view = new DataView(bytes.buffer);
  const str = (o, s) => [...s].forEach((c, i) => view.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); view.setUint32(4, 36 + n, true); str(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, 8000, true); view.setUint32(28, 8000, true); view.setUint16(32, 1, true);
  view.setUint16(34, 8, true); str(36, 'data'); view.setUint32(40, n, true);
  bytes.fill(128, 44);
  return 'data:audio/wav;base64,' + btoa(String.fromCharCode(...bytes));
})();
