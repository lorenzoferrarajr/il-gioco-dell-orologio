// Aggiornamento automatico. Il service worker (sw.js) installa da solo le nuove versioni del gioco;
// qui la pagina se ne accorge e si ricarica, ma solo in un momento tranquillo: quando l'app è in
// background oppure quando si è sul menu. A metà di un gioco aspetta il ritorno al menu.

const CHECK_EVERY = 30 * 60 * 1000; // l'iPad può tenere l'app aperta per giorni: ogni tanto si controlla
let pending = false;
let isSafe = () => false;

/** C'è una nuova versione pronta che aspetta il momento giusto? */
export const updatePending = () => pending;

/** Ricarica se c'è una nuova versione e il momento è tranquillo. */
export function reloadIfSafe() {
  if (pending && (document.hidden || isSafe())) {
    sessionStorage.setItem('orologio:updated', '1');
    location.reload();
  }
}

/** true una volta sola, subito dopo un ricaricamento per aggiornare. */
export function justUpdated() {
  const v = sessionStorage.getItem('orologio:updated') === '1';
  sessionStorage.removeItem('orologio:updated');
  return v;
}

/** safe(): true quando si può ricaricare senza disturbare (ad esempio sul menu). */
export function setupUpdates(safe) {
  isSafe = safe;
  const sw = navigator.serviceWorker;
  // Alla prima installazione il service worker prende il controllo, ma non c'è niente da ricaricare.
  let hadController = !!sw.controller;
  sw.addEventListener('controllerchange', () => {
    if (!hadController) { hadController = true; return; }
    pending = true;
    reloadIfSafe();
  });
  sw.register('./sw.js').then(reg => {
    const check = () => reg.update().catch(() => { /* offline: si riprova più tardi */ });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) reloadIfSafe();
      else check(); // l'app torna in primo piano: è il momento di guardare se c'è una novità
    });
    setInterval(check, CHECK_EVERY);
  }).catch(() => {});
}
