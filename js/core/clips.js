// Frasi → clip audio pre-generate (logica pura, testata; la usa anche tools/genera-voci.mjs).
// Ogni testo detto da Tic viene diviso in frasi; ogni frase ha un file MP3 per voce,
// con nome ricavato dal testo: assets/voci/<voce>/<id>.mp3

/** Divide un testo in frasi: "Evviva! Sono le tre." → ["Evviva!", "Sono le tre."] */
export function segments(text) {
  return (String(text).match(/[^.!?]+[.!?]*/g) ?? [])
    .map(s => s.replace(/\s+/g, ' ').trim())
    .filter(s => /[\p{L}\d]/u.test(s));
}

/** Chiave di una frase: senza punteggiatura finale, così "Sono le tre" e "Sono le tre!" usano la stessa clip. */
export function clipKey(segment) {
  return segment.replace(/\s+/g, ' ').replace(/[\s.!?]+$/, '').trim();
}

/** Id stabile (FNV-1a a 32 bit, esadecimale) della chiave. */
export function clipId(key) {
  let h = 0x811c9dc5;
  for (const ch of key) {
    h ^= ch.codePointAt(0);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}
