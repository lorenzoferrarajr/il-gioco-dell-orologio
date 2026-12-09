#!/usr/bin/env node
// Calcola l'impronta dei file del gioco (la lista ASSETS di sw.js) e la scrive in VERSION, dentro sw.js.
// Va rilanciato dopo ogni modifica ai file del gioco: così il browser vede una nuova versione e la installa.
// npm test controlla che l'impronta sia aggiornata.
//
// Uso:  node tools/versione.mjs [--controlla]
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const ROOT = new URL('..', import.meta.url).pathname;
const SW = join(ROOT, 'sw.js');

/** I file elencati in ASSETS (senza './', che è index.html). */
export function assetFiles(sw = readFileSync(SW, 'utf8')) {
  const list = sw.slice(sw.indexOf('const ASSETS = ['), sw.indexOf('];'));
  return [...list.matchAll(/'\.\/([^']*)'/g)].map(m => m[1]).filter(Boolean);
}

/** Impronta (12 cifre esadecimali) del contenuto di tutti i file del gioco. */
export function computeVersion() {
  const hash = createHash('sha256');
  for (const f of assetFiles().sort()) {
    hash.update(f + '\0');
    hash.update(readFileSync(join(ROOT, f)));
    hash.update('\0');
  }
  return hash.digest('hex').slice(0, 12);
}

export function currentVersion(sw = readFileSync(SW, 'utf8')) {
  return /const VERSION = '([^']*)';/.exec(sw)?.[1] ?? null;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const sw = readFileSync(SW, 'utf8');
  const version = computeVersion();
  if (process.argv.includes('--controlla')) {
    console.log(currentVersion(sw) === version ? `aggiornata: ${version}` : `da aggiornare: ${currentVersion(sw)} → ${version}`);
  } else if (currentVersion(sw) === version) {
    console.log(`Versione già aggiornata: ${version}`);
  } else {
    writeFileSync(SW, sw.replace(/const VERSION = '[^']*';/, `const VERSION = '${version}';`));
    console.log(`Nuova versione: ${version}`);
  }
}
