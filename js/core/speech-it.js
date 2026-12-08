// Trasforma un orario nella frase italiana parlata: "Sono le tre e un quarto".

const HOURS = ['dodici', 'una', 'due', 'tre', 'quattro', 'cinque', 'sei',
  'sette', 'otto', 'nove', 'dieci', 'undici', 'dodici'];

const UNITS = ['zero', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto', 'nove',
  'dieci', 'undici', 'dodici', 'tredici', 'quattordici', 'quindici', 'sedici',
  'diciassette', 'diciotto', 'diciannove'];

const TENS = { 2: 'venti', 3: 'trenta', 4: 'quaranta', 5: 'cinquanta' };

/** Numero 0..59 in lettere (ventuno, ventotto, ventitré...). */
export function numberWords(n) {
  if (n < 20) return UNITS[n];
  const t = Math.floor(n / 10), u = n % 10;
  let tens = TENS[t];
  if (u === 0) return tens;
  if (u === 1 || u === 8) tens = tens.slice(0, -1);
  return tens + (u === 3 ? 'tré' : UNITS[u]);
}

function hourName(h) {
  return h === 1 ? "l'una" : `le ${HOURS[h]}`;
}

/** h: 1..12, m: 0..59 -> "le tre e un quarto" (senza verbo) */
export function timePhrase(h, m) {
  const next = h === 12 ? 1 : h + 1;
  if (m === 0) return hourName(h);
  if (m === 15) return `${hourName(h)} e un quarto`;
  if (m === 30) return `${hourName(h)} e mezza`;
  if (m === 45) return `${hourName(next)} meno un quarto`;
  if (m === 40 || m === 50 || m === 55) return `${hourName(next)} meno ${numberWords(60 - m)}`;
  if (m === 1) return `${hourName(h)} e un minuto`;
  return `${hourName(h)} e ${numberWords(m)}`;
}

/** Frase completa: "Sono le tre e mezza" / "È l'una meno un quarto" */
export function timeSentence(h, m) {
  const p = timePhrase(h, m);
  return (p.startsWith("l'una") ? 'È ' : 'Sono ') + p;
}
