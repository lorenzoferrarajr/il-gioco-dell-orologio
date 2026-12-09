// Tutte le frasi che Tic dice ad alta voce (logica pura, testata).
// Stanno qui, in un posto solo, perché per ognuna c'è una clip audio registrata:
// allLines() le elenca tutte e tools/genera-voci.mjs crea gli MP3 che mancano.
// Se si aggiunge o cambia una frase, rilanciare: node tools/genera-voci.mjs
import { timePhrase, timeSentence } from './speech-it.js';
import { setHint, readHint } from './questions.js';
import { ACTIVITIES, atPhrase } from './day.js';
import { STICKERS } from './stickers.js';
import { EVENTS, dayTimeSentence, allDayTimes } from './dayline.js';

// Chi gioca: cambia le lodi al maschile o al femminile.
export const CHILDREN = ['bimbo', 'bimba'];
let child = null;
export function setChild(c) { child = CHILDREN.includes(c) ? c : null; }
export const getChild = () => child;
const g = (c, m, f, neutral) => (c === 'bimbo' ? m : c === 'bimba' ? f : neutral);

export const LINES = {
  hello: 'Ciao! Sono Tic, il gufo!',
  menuGreet: "Ciao! Sono Tic, il gufo. Impariamo insieme a leggere l'orologio! Scegli un gioco.",
  chooseGame: 'Scegli un gioco!',
  comingSoon: 'Questo gioco arriva presto!',
  chooseLevel: 'Scegli un livello!',
  whatTime: 'Che ore sono?',
  findPairs: 'Trova le coppie: ogni orologio con la sua ora!',
  esploraIntro: 'Muovi le lancette con il dito! La lancetta corta e rossa segna le ore. La lancetta lunga e blu segna i minuti.',
  ghostHelp: 'Ti aiuto io: segui le lancette trasparenti!',
  dayIntro: 'Ecco la giornata di Tic!',
  findClock: "Trova l'orologio giusto!",
  albumEmpty: 'Qui ci sono i tuoi adesivi. Ogni tre stelle ne vinci uno nuovo!',
  albumOne: 'Hai un adesivo! Toccalo per sentire il suo nome.',
  albumLocked: 'Gioca e vinci le stelle per scoprire questo adesivo!',
  whoPlays: 'Chi gioca? Un bimbo o una bimba?',
  chooseVoice: 'Adesso scegli la mia voce!',
  voiceSample: 'Ciao! Sono Tic, il gufo. Ti piace la mia voce?',
  voiceTest: 'Ciao! Sono Tic, il gufo. Sono le quattro meno un quarto.',
  daylineIntro: 'Muovi le lancette, oppure tocca la linea del giorno! Guarda il sole e la luna.',
  sunrise: 'Sorge il sole: buongiorno!',
  sunset: 'Il sole tramonta: arriva la luna!',
  wrongHalf: 'Le lancette sono giuste! Ma è il momento sbagliato del giorno: guarda il sole e la luna. Fai fare un giro intero alla lancetta corta.',
};

export const NEUTRAL_PRAISE = ['Evviva!', 'Esatto!', 'Perfetto!', 'Ottimo lavoro!', 'Che forza!', 'Giusto!', 'Fantastico!'];

export function praiseList(c = child) {
  return [...NEUTRAL_PRAISE, ...g(c, ['Bravo!', 'Bravissimo!'], ['Brava!', 'Bravissima!'], [])];
}

export function praise(rnd = Math.random, c = child) {
  const list = praiseList(c);
  return list[Math.floor(rnd() * list.length)];
}

export const hiChild = c => g(c, 'Ciao bimbo!', 'Ciao bimba!', 'Ciao!');

/** "Bravo! Sono le tre e mezza!" */
export const praiseTime = (h, m, rnd, c = child) => `${praise(rnd, c)} ${timeSentence(h, m)}!`;

export const showMe = (h, m) => `Fammi vedere ${timePhrase(h, m)}!`;

export const daySentence = (activity, dm) => `${activity.sentence} ${atPhrase(dm)}.`;

export const stickerName = name => name.charAt(0).toUpperCase() + name.slice(1) + '!';

export const albumCount = n => `Hai ${n} adesivi! Toccali per sentire il loro nome.`;

export const albumFull = (c = child) => `Hai trovato tutti gli adesivi! ${g(c, 'Sei un campione!', 'Sei una campionessa!', 'Fantastico!')}`;

export function results(stars, sticker, c = child) {
  const msg = {
    3: `Tre stelle! Tutte giuste! ${g(c, 'Sei bravissimo!', 'Sei bravissima!', 'Fantastico!')}`,
    2: 'Due stelle! Molto bene!',
    1: 'Una stella! Ti stai allenando benissimo, riproviamo?',
  }[stars];
  return sticker ? `${msg} E hai vinto un nuovo adesivo: ${sticker.name}!` : msg;
}

/** Ogni testo che Tic può dire (per generare le clip e per i test). */
export function allLines() {
  const out = new Set(Object.values(LINES));
  const kids = [null, ...CHILDREN];
  const hms = [];
  for (let h = 1; h <= 12; h++) for (let m = 0; m < 60; m++) hms.push([h, m]);
  const by5 = hms.filter(([, m]) => m % 5 === 0);

  for (const c of kids) {
    praiseList(c).forEach(p => out.add(p));
    out.add(hiChild(c));
    out.add(albumFull(c));
    for (const s of [1, 2, 3]) out.add(results(s, null, c));
  }
  hms.forEach(([h, m]) => out.add(timeSentence(h, m)));
  for (const [h, m] of by5) {
    out.add(timePhrase(h, m));
    out.add(showMe(h, m));
    const t = h * 60 + m;
    out.add(setHint(t, t + 1)); // lancetta lunga sbagliata
    out.add(setHint(t, t + 60)); // solo la lancetta corta sbagliata
  }
  out.add(readHint(0, 60));
  out.add(readHint(0, 5));
  for (const a of ACTIVITIES) {
    for (let dm = Math.ceil(a.from / 5) * 5; dm <= a.to; dm += 5) out.add(daySentence(a, dm));
  }
  STICKERS.forEach(s => { out.add(stickerName(s.name)); out.add(`E hai vinto un nuovo adesivo: ${s.name}!`); });
  for (let n = 2; n < STICKERS.length; n++) out.add(albumCount(n));
  allDayTimes().forEach(t => out.add(dayTimeSentence(t)));
  EVENTS.forEach(e => { out.add(e.now); out.add(e.ask); });
  return [...out];
}
