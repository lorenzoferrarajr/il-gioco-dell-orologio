import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;

function walk(dir) {
  return readdirSync(join(root, dir)).flatMap(name => {
    const rel = join(dir, name);
    return statSync(join(root, rel)).isDirectory() ? walk(rel) : [rel];
  });
}

test('il service worker mette in cache tutti i file del gioco', () => {
  const sw = readFileSync(join(root, 'sw.js'), 'utf8');
  const listed = new Set([...sw.matchAll(/'\.\/([^']*)'/g)].map(m => m[1]));
  // Le clip delle voci si mettono in cache a parte (vedi sw.js); frasi.json invece va in ASSETS.
  const isClip = f => f.startsWith('assets/voci/') && f.endsWith('.mp3');
  const missing = ['js', 'css', 'assets'].flatMap(walk).filter(f => !isClip(f) && !listed.has(f));
  assert.deepEqual(missing, [], 'aggiungi questi file ad ASSETS in sw.js');
  for (const f of listed) {
    if (f === '') continue;
    assert.doesNotThrow(() => statSync(join(root, f)), `${f} elencato in sw.js ma non esiste`);
  }
});

test('la versione in sw.js corrisponde ai file del gioco', async () => {
  const { computeVersion, currentVersion } = await import('../tools/versione.mjs');
  assert.equal(currentVersion(), computeVersion(), 'hai cambiato dei file del gioco: lancia node tools/versione.mjs');
});
