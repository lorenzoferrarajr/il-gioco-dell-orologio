import test from 'node:test';
import assert from 'node:assert/strict';
import { fromHM } from '../js/core/time.js';
import { LEVELS, makeTargets, makeChoices, swapHands, setHint, readHint, dialNumber, starsFor, memoryStars } from '../js/core/questions.js';

test('lancette scambiate', () => {
  assert.equal(swapHands(fromHM(3, 0)), fromHM(12, 15));
  assert.equal(swapHands(fromHM(6, 15)), fromHM(3, 30));
});

test('obiettivi diversi e del livello giusto', () => {
  for (const { step } of LEVELS) {
    for (let k = 0; k < 30; k++) {
      const ts = makeTargets(step, 5);
      assert.equal(ts.length, 5);
      assert.equal(new Set(ts).size, 5);
      ts.forEach(t => assert.equal(t % step, 0));
    }
  }
});

test('3 risposte diverse, una giusta, tutte del livello', () => {
  for (const { step } of LEVELS) {
    for (let k = 0; k < 100; k++) {
      const [target] = makeTargets(step, 1);
      const ch = makeChoices(target, step);
      assert.equal(ch.length, 3);
      assert.equal(new Set(ch).size, 3);
      assert.ok(ch.includes(target));
      ch.forEach(t => assert.equal(t % step, 0));
    }
  }
});

test('numeri sul quadrante con articolo', () => {
  assert.equal(dialNumber(3), 'il tre');
  assert.equal(dialNumber(1), "l'uno");
  assert.equal(dialNumber(8), "l'otto");
  assert.equal(dialNumber(11), "l'undici");
  assert.equal(dialNumber(12), 'il dodici');
});

test('suggerimenti', () => {
  assert.equal(setHint(fromHM(3, 30), fromHM(3, 15)), 'La lancetta lunga e blu deve indicare il sei.');
  assert.equal(setHint(fromHM(3, 0), fromHM(5, 0)), 'La lancetta corta e rossa deve indicare il tre.');
  assert.equal(setHint(fromHM(7, 45), fromHM(8, 45)), "La lancetta corta e rossa deve stare tra il sette e l'otto.");
  assert.match(readHint(fromHM(3, 45), fromHM(4, 45)), /corta e rossa/);
  assert.match(readHint(fromHM(3, 45), fromHM(3, 15)), /lunga e blu/);
});

test('stelle del memory', () => {
  assert.equal(memoryStars(4, 2), 3);
  assert.equal(memoryStars(4, 4), 2);
  assert.equal(memoryStars(4, 9), 1);
});

test('stelle: almeno una sempre', () => {
  assert.equal(starsFor(5, 5), 3);
  assert.equal(starsFor(3, 5), 2);
  assert.equal(starsFor(0, 5), 1);
});
