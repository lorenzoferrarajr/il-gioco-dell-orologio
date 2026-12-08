// "La mia giornata": attività di Tic con orari plausibili (logica pura, testata).
import { toHM } from './time.js';
import { timePhrase } from './speech-it.js';
import { shuffle } from './questions.js';

const hm = (h, m) => h * 60 + m; // minuti del giorno, 0..1439

export const ACTIVITIES = [
  { id: 'sveglia', icon: '⏰', name: 'La sveglia', sentence: 'Tic si sveglia', from: hm(6, 30), to: hm(8, 0) },
  { id: 'colazione', icon: '🥣', name: 'La colazione', sentence: 'Tic fa colazione', from: hm(7, 0), to: hm(8, 30) },
  { id: 'scuola', icon: '🎒', name: 'La scuola', sentence: 'Tic va a scuola', from: hm(7, 45), to: hm(8, 45) },
  { id: 'merenda', icon: '🍎', name: 'La merenda', sentence: 'Tic fa merenda', from: hm(10, 0), to: hm(11, 0) },
  { id: 'pranzo', icon: '🍝', name: 'Il pranzo', sentence: 'Tic pranza', from: hm(12, 0), to: hm(13, 30) },
  { id: 'parco', icon: '⚽', name: 'Il parco', sentence: 'Tic gioca al parco', from: hm(16, 0), to: hm(18, 0) },
  { id: 'bagnetto', icon: '🛁', name: 'Il bagnetto', sentence: 'Tic fa il bagnetto', from: hm(18, 0), to: hm(19, 30) },
  { id: 'cena', icon: '🍲', name: 'La cena', sentence: 'Tic cena', from: hm(19, 0), to: hm(20, 30) },
  { id: 'storia', icon: '📖', name: 'La storia', sentence: 'Tic legge una storia', from: hm(20, 0), to: hm(21, 0) },
  { id: 'nanna', icon: '🌙', name: 'La nanna', sentence: 'Tic va a dormire', from: hm(20, 30), to: hm(21, 30) },
];

/** n attività in ordine di giornata, con orari crescenti multipli di step. */
export function makeDay(step, n, rnd = Math.random) {
  for (let attempt = 0; attempt < 500; attempt++) {
    const chosen = shuffle(ACTIVITIES, rnd).slice(0, n)
      .sort((a, b) => ACTIVITIES.indexOf(a) - ACTIVITIES.indexOf(b));
    const out = [];
    let prev = -1;
    for (const activity of chosen) {
      const first = Math.ceil(Math.max(activity.from, prev + 1) / step) * step;
      if (first > activity.to) break;
      const count = Math.floor((activity.to - first) / step) + 1;
      const time = first + Math.floor(rnd() * count) * step;
      out.push({ activity, time });
      prev = time;
    }
    if (out.length === n) return out;
  }
  throw new Error('impossibile generare la giornata');
}

export function dayPart(dm) {
  if (dm < 12 * 60) return 'di mattina';
  if (dm < 18 * 60) return 'del pomeriggio';
  return 'di sera';
}

/** "alle sette e mezza di sera", "all'una del pomeriggio", "a mezzogiorno e mezza" */
export function atPhrase(dm) {
  const { h, m } = toHM(dm);
  const p = timePhrase(h, m);
  if (dm >= 6 * 60 && dm < 18 * 60 && p.startsWith('le dodici')) return 'a mezzogiorno' + p.slice('le dodici'.length);
  const at = p.startsWith("l'una") ? 'all' + p.slice(1) : 'al' + p;
  return `${at} ${dayPart(dm)}`;
}

/** Colore del cielo per la scena. */
export function sky(dm) {
  if (dm < 12 * 60) return 'morning';
  if (dm < 18 * 60) return 'afternoon';
  return 'evening';
}
