import test from 'node:test';
import assert from 'node:assert/strict';
import { makeDay, atPhrase, ACTIVITIES } from '../js/core/day.js';
import { unlockedCount, STICKERS } from '../js/core/stickers.js';
import { LEVELS } from '../js/core/questions.js';

const hm = (h, m) => h * 60 + m;

test('frasi con la preposizione e il momento del giorno', () => {
  assert.equal(atPhrase(hm(7, 30)), 'alle sette e mezza di mattina');
  assert.equal(atPhrase(hm(13, 0)), "all'una del pomeriggio");
  assert.equal(atPhrase(hm(12, 30)), 'a mezzogiorno e mezza');
  assert.equal(atPhrase(hm(12, 0)), 'a mezzogiorno');
  assert.equal(atPhrase(hm(18, 45)), 'alle sette meno un quarto di sera');
  assert.equal(atPhrase(hm(21, 0)), 'alle nove di sera');
});

test('giornata: orari crescenti, nel loro intervallo, del livello giusto', () => {
  for (const { step } of LEVELS) {
    for (let k = 0; k < 200; k++) {
      const day = makeDay(step, 5);
      assert.equal(day.length, 5);
      let prev = -1;
      for (const { activity, time } of day) {
        assert.ok(time > prev, 'orari crescenti');
        assert.ok(time >= activity.from && time <= activity.to, activity.id);
        assert.equal(time % step, 0);
        prev = time;
      }
      const idx = day.map(d => ACTIVITIES.indexOf(d.activity));
      assert.deepEqual(idx, [...idx].sort((a, b) => a - b));
    }
  }
});

test('adesivi: uno ogni 3 stelle, non oltre il totale', () => {
  assert.equal(unlockedCount(0), 0);
  assert.equal(unlockedCount(2), 0);
  assert.equal(unlockedCount(3), 1);
  assert.equal(unlockedCount(10), 3);
  assert.equal(unlockedCount(9999), STICKERS.length);
});
