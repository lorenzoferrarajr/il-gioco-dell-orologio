// "Giorno e notte": la linea del giorno da mezzanotte a mezzanotte (logica pura, testata).
// Qui il tempo è in minuti del giorno, 0..1439 (l'orologio invece ne vede solo 12 ore: 0..719).
import { toHM } from './time.js';
import { timePhrase } from './speech-it.js';

export const DAY_MINUTES = 1440;

const hm = (h, m) => h * 60 + m;

/** Le tappe della giornata, in ordine. */
export const EVENTS = [
  { id: 'colazione', icon: '🥣', time: hm(7, 0), now: 'È ora di fare colazione!', ask: "Metti l'ora della colazione!" },
  { id: 'scuola', icon: '🏫', time: hm(8, 20), now: 'È ora di entrare a scuola!', ask: "Metti l'ora dell'entrata a scuola!" },
  { id: 'pranzo', icon: '🍝', time: hm(12, 30), now: 'È ora di pranzare a mensa!', ask: "Metti l'ora del pranzo a mensa!" },
  { id: 'uscita', icon: '🎒', time: hm(16, 20), now: 'È ora di uscire da scuola!', ask: "Metti l'ora dell'uscita da scuola!" },
  { id: 'cena', icon: '🍲', time: hm(19, 0), now: 'È ora di cena!', ask: "Metti l'ora della cena!" },
  { id: 'favola', icon: '📖', time: hm(20, 30), now: 'È ora della favola!', ask: "Metti l'ora della favola!" },
];

/** I momenti del giorno, per le scritte sulla linea. */
export const PARTS = [
  { id: 'notte', label: 'Notte', from: 0, to: hm(6, 0) },
  { id: 'mattina', label: 'Mattina', from: hm(6, 0), to: hm(12, 0) },
  { id: 'pomeriggio', label: 'Pomeriggio', from: hm(12, 0), to: hm(18, 0) },
  { id: 'sera', label: 'Sera', from: hm(18, 0), to: hm(22, 0) },
  { id: 'notte', label: 'Notte', from: hm(22, 0), to: DAY_MINUTES },
];

export function dayNormalize(dm) {
  return ((dm % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES;
}

export function partOf(dm) {
  const t = dayNormalize(dm);
  return PARTS.find(p => t >= p.from && t < p.to);
}

const PART_WORDS = { notte: 'di notte', mattina: 'di mattina', pomeriggio: 'del pomeriggio', sera: 'di sera' };

/** "Sono le sette di mattina", "È l'una di notte", "È mezzogiorno e mezza", "È mezzanotte meno un quarto". */
export function dayTimeSentence(dm) {
  const t = dayNormalize(Math.round(dm));
  const { h, m } = toHM(t);
  const p = timePhrase(h, m);
  if (p.startsWith('le dodici')) {
    const word = t >= hm(6, 0) && t < hm(18, 0) ? 'mezzogiorno' : 'mezzanotte';
    return 'È ' + word + p.slice('le dodici'.length);
  }
  return `${p.startsWith("l'una") ? 'È' : 'Sono'} ${p} ${PART_WORDS[partOf(t).id]}`;
}

/** "4:20" anche il pomeriggio, come sull'orologio: 0:30 e 12:30 sono entrambe "12:30". */
export function format12(dm) {
  const t = dayNormalize(Math.round(dm));
  return `${Math.floor(t / 60) % 12 || 12}:${String(t % 60).padStart(2, '0')}`;
}

/**
 * Il giro dell'orologio a 12 ore è passato da "from" a "to" (0..719): di quanti minuti è andato avanti
 * (o indietro, se negativo)? Si prende il giro più corto, come fa la mano che trascina la lancetta.
 */
export function clockDelta(from, to) {
  return ((((to - from + 360) % 720) + 720) % 720) - 360;
}

/** Ora legale europea: dall'ultima domenica di marzo all'ultima domenica di ottobre. */
export function isSummerTime(date) {
  const y = date.getFullYear();
  const lastSunday = month => {
    const d = new Date(y, month + 1, 0);
    return d.getDate() - d.getDay();
  };
  const md = date.getMonth() * 100 + date.getDate();
  return md >= 200 + lastSunday(2) && md < 900 + lastSunday(9);
}

/**
 * Alba e tramonto (minuti del giorno, ora italiana, arrotondati a 5 minuti) per il giorno "date".
 * Formula della NOAA; di default al centro dell'Italia (Roma circa): bastano pochi minuti di precisione.
 */
export function sunTimes(date, lat = 42, lon = 12.5) {
  const rad = Math.PI / 180;
  const start = new Date(date.getFullYear(), 0, 1);
  const n = Math.round((new Date(date.getFullYear(), date.getMonth(), date.getDate()) - start) / 864e5);
  const g = (2 * Math.PI / 365) * n;
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g)
    + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const eqTime = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g)
    - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const cosHa = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl);
  const ha = Math.acos(Math.max(-1, Math.min(1, cosHa))) / rad;
  const offset = isSummerTime(date) ? 120 : 60;
  const round5 = x => Math.round(x / 5) * 5;
  return {
    rise: round5(720 - 4 * (lon + ha) - eqTime + offset),
    set: round5(720 - 4 * (lon - ha) - eqTime + offset),
  };
}

export function isDaytime(dm, sun) {
  const t = dayNormalize(dm);
  return t >= sun.rise && t < sun.set;
}

/** Altezza del sole (di giorno) o della luna (di notte) sulla linea: 0 all'orizzonte, 1 in cima. */
export function skyHeight(dm, sun) {
  const t = dayNormalize(dm);
  if (isDaytime(t, sun)) return Math.sin(Math.PI * (t - sun.rise) / (sun.set - sun.rise));
  const night = DAY_MINUTES - (sun.set - sun.rise);
  return Math.sin(Math.PI * dayNormalize(t - sun.set) / night);
}

/**
 * Il sole è sorto o tramontato andando da "from" avanti di "moved" minuti? Se li ha passati tutti e due
 * (dalle 6 alle 20) conta l'ultimo. Tornando indietro nel tempo non si dice niente: il sole non tramonta all'indietro.
 */
export function sunEvent(from, moved, sun) {
  if (moved <= 0 || moved >= DAY_MINUTES) return null;
  let last = null, lastAt = 0;
  for (const [name, t] of [['sunrise', sun.rise], ['sunset', sun.set]]) {
    const after = dayNormalize(t - from) || DAY_MINUTES; // minuti da "from" al prossimo passaggio
    if (after <= moved && after > lastAt) { last = name; lastAt = after; }
  }
  return last;
}

/** La tappa che cade esattamente a quell'ora, se c'è. */
export const eventAt = dm => EVENTS.find(e => e.time === dayNormalize(Math.round(dm))) ?? null;

/** Ogni orario del giorno di 5 in 5 minuti (per le clip della voce). */
export function allDayTimes() {
  const out = [];
  for (let t = 0; t < DAY_MINUTES; t += 5) out.push(t);
  return out;
}
