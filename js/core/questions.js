// Generazione delle domande e dei suggerimenti (logica pura, testata).
import { normalize, snap, toHM, fromHM, randomTime } from './time.js';
import { numberWords } from './speech-it.js';

export const LEVELS = [
  { id: 1, step: 60, name: 'Ore', example: fromHM(3, 0), ring: false },
  { id: 2, step: 30, name: "Mezz'ore", example: fromHM(3, 30), ring: false },
  { id: 3, step: 15, name: 'Quarti', example: fromHM(4, 15), ring: true },
  { id: 4, step: 5, name: '5 minuti', example: fromHM(8, 20), ring: true },
];

export function shuffle(arr, rnd = Math.random) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** n orari diversi, multipli di step. Oltre il livello 1 preferisce orari "non tondi". */
export function makeTargets(step, n, rnd = Math.random) {
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < 1000) {
    const t = randomTime(step, -1, rnd);
    if (step < 60 && t % 60 === 0 && rnd() < 0.75) continue;
    if (out.includes(t)) continue;
    out.push(t);
  }
  return out;
}

/** L'errore tipico: leggere la lancetta lunga come ore e la corta come minuti. */
export function swapHands(t) {
  const { h, m } = toHM(t);
  return fromHM(Math.round(m / 5) || 12, (h % 12) * 5);
}

/** 3 risposte (la giusta + 2 errori plausibili), mescolate. */
export function makeChoices(target, step, rnd = Math.random) {
  const candidates = [normalize(target + 60), normalize(target - 60), snap(swapHands(target), step)];
  if (step < 60) candidates.push(normalize(target + step), normalize(target - step));
  const picked = [];
  for (const c of shuffle(candidates, rnd)) {
    if (c !== target && !picked.includes(c)) picked.push(c);
    if (picked.length === 2) break;
  }
  while (picked.length < 2) {
    const c = randomTime(step, target, rnd);
    if (!picked.includes(c)) picked.push(c);
  }
  return shuffle([target, ...picked], rnd);
}

/** "il tre", "l'otto", "l'undici", "l'uno" */
export function dialNumber(n) {
  const w = numberWords(n);
  return /^[aeiou]/.test(w) ? "l'" + w : 'il ' + w;
}

/** Suggerimento per "Muovi le lancette": dice dove deve andare la lancetta sbagliata. */
export function setHint(target, current) {
  const T = toHM(target), C = toHM(current);
  if (T.m !== C.m) {
    return `La lancetta lunga e blu deve indicare ${dialNumber(Math.round(T.m / 5) || 12)}.`;
  }
  if (T.m === 0) return `La lancetta corta e rossa deve indicare ${dialNumber(T.h)}.`;
  const next = T.h === 12 ? 1 : T.h + 1;
  return `La lancetta corta e rossa deve stare tra ${dialNumber(T.h)} e ${dialNumber(next)}.`;
}

/** Suggerimento per "Che ore sono?": indica quale lancetta guardare. */
export function readHint(target, chosen) {
  if (toHM(target).h !== toHM(chosen).h) return 'Guarda bene la lancetta corta e rossa: segna le ore.';
  return 'Le ore sono giuste! Ora guarda la lancetta lunga e blu: segna i minuti.';
}

/** Memory: pochi errori = 3 stelle (un po' di tentativi a vuoto sono normali). */
export function memoryStars(pairs, mistakes) {
  if (mistakes <= Math.floor(pairs / 2)) return 3;
  if (mistakes <= pairs) return 2;
  return 1;
}

/** 5 su 5 = 3 stelle, almeno 3 = 2 stelle, altrimenti 1: si vince sempre qualcosa. */
export function starsFor(score, total) {
  if (score >= total) return 3;
  if (score >= Math.ceil(total / 2)) return 2;
  return 1;
}
