// Album degli adesivi: uno nuovo ogni 3 stelle guadagnate (le stelle si accumulano a ogni turno).

export const STARS_PER_STICKER = 3;

export const STICKERS = [
  { icon: '🦁', name: 'il leone' }, { icon: '🐢', name: 'la tartaruga' }, { icon: '🐙', name: 'il polpo' },
  { icon: '🦊', name: 'la volpe' }, { icon: '🐧', name: 'il pinguino' }, { icon: '🦄', name: "l'unicorno" },
  { icon: '🦕', name: 'il dinosauro' }, { icon: '🐳', name: 'la balena' }, { icon: '🚀', name: 'il razzo' },
  { icon: '🌈', name: "l'arcobaleno" }, { icon: '🦋', name: 'la farfalla' }, { icon: '🦔', name: 'il riccio' },
  { icon: '🐼', name: 'il panda' }, { icon: '🐞', name: 'la coccinella' }, { icon: '🐨', name: 'il koala' },
  { icon: '🦩', name: 'il fenicottero' }, { icon: '🦒', name: 'la giraffa' }, { icon: '🐬', name: 'il delfino' },
  { icon: '🐱', name: 'il gatto' }, { icon: '🐶', name: 'il cane' }, { icon: '🐸', name: 'la rana' },
  { icon: '🐝', name: "l'ape" }, { icon: '🎂', name: 'la torta' }, { icon: '🏰', name: 'il castello' },
];

export function unlockedCount(totalStars) {
  return Math.min(STICKERS.length, Math.floor(totalStars / STARS_PER_STICKER));
}

export function walletStars(store) {
  return store.get('wallet', { stars: 0 }).stars;
}

/** Aggiunge stelle al salvadanaio; restituisce gli adesivi appena sbloccati. */
export function addStars(store, n) {
  const before = walletStars(store);
  const after = before + n;
  store.set('wallet', { stars: after });
  return { total: after, newStickers: STICKERS.slice(unlockedCount(before), unlockedCount(after)) };
}
