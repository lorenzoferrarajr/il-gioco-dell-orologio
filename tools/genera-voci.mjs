#!/usr/bin/env node
// Genera con Amazon Polly le clip MP3 di tutte le frasi di Tic (vedi js/core/lines.js),
// per ogni voce, in assets/voci/<voce>/<id>.mp3, e l'elenco assets/voci/frasi.json.
// Crea solo le clip che mancano: si può rilanciare dopo aver aggiunto o cambiato frasi.
//
// Uso:  node tools/genera-voci.mjs [--pulisci] [--prova]
//   --pulisci  cancella le clip di frasi che il gioco non usa più
//   --prova    non chiama Polly: dice solo quante clip mancano
// Serve l'AWS CLI con il profilo "polly-voice-generation" (o AWS_PROFILE).
import { execFile } from 'node:child_process';
import { mkdir, readdir, rename, unlink, writeFile, access } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { allLines } from '../js/core/lines.js';
import { segments, clipKey, clipId } from '../js/core/clips.js';
import { VOICES } from '../js/core/voice.js';

const run = promisify(execFile);
const ROOT = new URL('..', import.meta.url).pathname;
const OUT = join(ROOT, 'assets/voci');
const PROFILE = process.env.AWS_PROFILE || 'polly-voice-generation';
const ENGINE = 'generative';
const PARALLEL = 6;
const args = new Set(process.argv.slice(2));

/** id → testo da far leggere a Polly (la prima volta che la frase compare, con la sua punteggiatura). */
export function phraseMap() {
  const map = new Map();
  for (const line of allLines()) {
    for (const seg of segments(line)) {
      const key = clipKey(seg);
      const id = clipId(key);
      const prev = map.get(id);
      if (prev && clipKey(prev) !== key) throw new Error(`collisione di id: "${prev}" / "${seg}"`);
      if (!prev) map.set(id, /[.!?]$/.test(seg) ? seg : seg + '.');
    }
  }
  return map;
}

const exists = f => access(f).then(() => true, () => false);

async function main() {
  const map = phraseMap();
  const todo = [];
  for (const v of VOICES) {
    await mkdir(join(OUT, v.id), { recursive: true });
    for (const [id, text] of map) {
      const file = join(OUT, v.id, id + '.mp3');
      if (!(await exists(file))) todo.push({ voice: v, file, text });
    }
  }
  const chars = todo.reduce((n, t) => n + t.text.length, 0);
  console.log(`${map.size} frasi × ${VOICES.length} voci; da generare: ${todo.length} clip (${chars} caratteri).`);

  if (!args.has('--prova')) {
    let done = 0, failed = 0;
    const worker = async () => {
      for (let t; (t = todo.shift());) {
        const tmp = t.file + '.tmp';
        try {
          await run('aws', ['polly', 'synthesize-speech', '--profile', PROFILE, '--engine', ENGINE,
            '--voice-id', t.voice.name, '--output-format', 'mp3', '--text', t.text, tmp]);
          await rename(tmp, t.file);
        } catch (e) {
          failed++;
          console.error(`\n✗ ${t.voice.name}: "${t.text}": ${e.stderr || e.message}`);
          await unlink(tmp).catch(() => {});
        }
        if (++done % 50 === 0) process.stdout.write(`  ${done}…`);
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, worker));
    if (done) console.log(`\nGenerate: ${done - failed}, errori: ${failed}.`);
    if (failed) process.exitCode = 1;
  }

  if (args.has('--pulisci')) {
    let removed = 0;
    for (const v of VOICES) {
      for (const f of await readdir(join(OUT, v.id))) {
        if (f.endsWith('.mp3') && !map.has(f.slice(0, -4))) { await unlink(join(OUT, v.id, f)); removed++; }
      }
    }
    console.log(`Clip non più usate cancellate: ${removed}.`);
  }

  if (args.has('--prova')) return;
  const sorted = Object.fromEntries([...map].sort(([a], [b]) => a.localeCompare(b)));
  await writeFile(join(OUT, 'frasi.json'), JSON.stringify(sorted, null, 1) + '\n');
}

if (import.meta.url === `file://${process.argv[1]}`) main();
