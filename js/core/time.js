// Logica pura del tempo: nessun accesso al DOM, testabile con node --test.
// Il tempo è rappresentato come minuti da mezzanotte/mezzogiorno: 0 .. 719 (quadrante a 12 ore).

export const CLOCK_MINUTES = 720;

export function normalize(total) {
  return ((total % CLOCK_MINUTES) + CLOCK_MINUTES) % CLOCK_MINUTES;
}

/** Minuti totali -> { h: 1..12, m: 0..59 } */
export function toHM(total) {
  const t = normalize(Math.round(total));
  const h = Math.floor(t / 60);
  return { h: h === 0 ? 12 : h, m: t % 60 };
}

/** (h, m) -> minuti totali (h può essere 0..23) */
export function fromHM(h, m) {
  return normalize((h % 12) * 60 + m);
}

/** Angoli delle lancette in gradi, 0 = ore 12, senso orario. Le lancette sono collegate. */
export function handAngles(total) {
  const t = normalize(total);
  return { hour: t / 2, minute: (t % 60) * 6 };
}

/** Arrotonda al passo del livello (60 = ore intere, 30, 15, 5, 1). */
export function snap(total, step) {
  return normalize(Math.round(total / step) * step);
}

/** Differenza angolare più breve da a verso b, in -180..180. */
export function angleDelta(a, b) {
  return ((((b - a + 180) % 360) + 360) % 360) - 180;
}

/** Angolo di un punto rispetto al centro (y verso il basso), 0 = ore 12, senso orario. */
export function pointerAngle(x, y) {
  const a = (Math.atan2(x, -y) * 180) / Math.PI;
  return (a + 360) % 360;
}

export function formatDigital(total) {
  const { h, m } = toHM(total);
  return `${h}:${String(m).padStart(2, '0')}`;
}

/** Un orario casuale multiplo di step, diverso da "avoid" se possibile. */
export function randomTime(step, avoid = -1, rnd = Math.random) {
  const n = CLOCK_MINUTES / step;
  let t;
  do t = Math.floor(rnd() * n) * step; while (t === avoid && n > 1);
  return t;
}
