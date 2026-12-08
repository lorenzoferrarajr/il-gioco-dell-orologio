import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { segments, clipKey, clipId } from '../js/core/clips.js';
import { allLines, praiseList, results, hiChild, albumFull, LINES } from '../js/core/lines.js';
import { VOICES } from '../js/core/voice.js';

const root = new URL('..', import.meta.url).pathname;

test('il testo si divide in frasi', () => {
  assert.deepEqual(segments('Evviva! Sono le tre e mezza!'), ['Evviva!', 'Sono le tre e mezza!']);
  assert.deepEqual(segments("Tic cena alle sette di sera. Trova l'orologio giusto!"),
    ['Tic cena alle sette di sera.', "Trova l'orologio giusto!"]);
  assert.deepEqual(segments('Sono le tre'), ['Sono le tre']);
  assert.deepEqual(segments(' ! '), []);
});

test('la punteggiatura finale non cambia la clip', () => {
  assert.equal(clipKey('Sono le tre!'), 'Sono le tre');
  assert.equal(clipId(clipKey('Sono le tre.')), clipId(clipKey('Sono le tre')));
  assert.notEqual(clipId('Sono le tre'), clipId('Sono le quattro'));
  assert.match(clipId('È l\'una'), /^[0-9a-f]{8}$/);
});

test('le lodi seguono chi gioca', () => {
  assert.ok(praiseList('bimbo').includes('Bravo!'));
  assert.ok(!praiseList('bimbo').includes('Brava!'));
  assert.ok(praiseList('bimba').includes('Bravissima!'));
  assert.ok(!praiseList(null).some(p => p.startsWith('Brav')));
  assert.equal(hiChild('bimba'), 'Ciao bimba!');
  assert.match(results(3, null, 'bimbo'), /Sei bravissimo!/);
  assert.match(results(3, null, 'bimba'), /Sei bravissima!/);
  assert.match(albumFull('bimba'), /campionessa/);
});

test('ogni frase di Tic ha la sua clip registrata, per ogni voce', () => {
  const file = join(root, 'assets/voci/frasi.json');
  assert.ok(existsSync(file), 'manca assets/voci/frasi.json: lancia node tools/genera-voci.mjs');
  const known = JSON.parse(readFileSync(file, 'utf8'));
  const missing = new Set();
  for (const line of allLines()) {
    for (const seg of segments(line)) {
      const id = clipId(clipKey(seg));
      if (!known[id]) missing.add(seg);
      for (const v of VOICES) if (!existsSync(join(root, 'assets/voci', v.id, id + '.mp3'))) missing.add(`${v.id}: ${seg}`);
    }
  }
  assert.deepEqual([...missing].slice(0, 10), [], 'frasi senza clip: lancia node tools/genera-voci.mjs');
});

test('i giochi non scrivono frasi a mano: stanno tutte in lines.js', () => {
  const dirs = ['js/games', 'js/core'];
  const bad = [];
  for (const dir of dirs) {
    for (const f of readdirSync(join(root, dir))) {
      const src = readFileSync(join(root, dir, f), 'utf8');
      for (const m of src.matchAll(/(?:say|speak)\(\s*(['"`])((?:\\.|(?!\1).)*)\1/g)) {
        const literal = m[2].replace(/\$\{[^}]*\}/g, '');
        if (/\p{L}/u.test(literal)) bad.push(`${dir}/${f}: ${m[0]}`);
      }
    }
  }
  assert.deepEqual(bad, []);
});

test('le frasi fisse non sono vuote', () => {
  for (const [k, v] of Object.entries(LINES)) assert.ok(segments(v).length, k);
});
