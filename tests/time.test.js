import test from 'node:test';
import assert from 'node:assert/strict';
import { toHM, fromHM, handAngles, snap, angleDelta, pointerAngle, formatDigital, randomTime } from '../js/core/time.js';

test('conversioni ora', () => {
  assert.deepEqual(toHM(0), { h: 12, m: 0 });
  assert.deepEqual(toHM(fromHM(15, 45)), { h: 3, m: 45 });
  assert.equal(fromHM(12, 0), 0);
  assert.equal(formatDigital(fromHM(3, 5)), '3:05');
});

test('le lancette sono collegate', () => {
  assert.deepEqual(handAngles(fromHM(3, 0)), { hour: 90, minute: 0 });
  assert.deepEqual(handAngles(fromHM(3, 30)), { hour: 105, minute: 180 });
  assert.deepEqual(handAngles(fromHM(9, 45)), { hour: 292.5, minute: 270 });
});

test('aggancio', () => {
  assert.equal(snap(fromHM(3, 8), 15), fromHM(3, 15));
  assert.equal(snap(fromHM(11, 50), 60), 0);
  assert.equal(snap(fromHM(3, 14), 30), fromHM(3, 0));
});

test('angoli', () => {
  assert.equal(angleDelta(350, 10), 20);
  assert.equal(angleDelta(10, 350), -20);
  assert.equal(pointerAngle(0, -1), 0);
  assert.equal(pointerAngle(1, 0), 90);
  assert.equal(pointerAngle(0, 1), 180);
  assert.equal(pointerAngle(-1, 0), 270);
});

test('orario casuale rispetta il passo', () => {
  for (let i = 0; i < 50; i++) {
    const t = randomTime(15, 0);
    assert.equal(t % 15, 0);
    assert.notEqual(t, 0);
  }
});
