import test from 'node:test';
import assert from 'node:assert/strict';
import {
  dayTimeSentence, format12, clockDelta, sunTimes, isSummerTime, isDaytime, skyHeight, partOf, eventAt, sunEvent, EVENTS,
} from '../js/core/dayline.js';

const hm = (h, m) => h * 60 + m;

test('frasi con il momento del giorno, mezzogiorno e mezzanotte', () => {
  assert.equal(dayTimeSentence(hm(7, 0)), 'Sono le sette di mattina');
  assert.equal(dayTimeSentence(hm(8, 20)), 'Sono le otto e venti di mattina');
  assert.equal(dayTimeSentence(hm(12, 30)), 'È mezzogiorno e mezza');
  assert.equal(dayTimeSentence(hm(11, 45)), 'È mezzogiorno meno un quarto');
  assert.equal(dayTimeSentence(hm(13, 0)), "È l'una del pomeriggio");
  assert.equal(dayTimeSentence(hm(16, 20)), 'Sono le quattro e venti del pomeriggio');
  assert.equal(dayTimeSentence(hm(19, 0)), 'Sono le sette di sera');
  assert.equal(dayTimeSentence(hm(20, 30)), 'Sono le otto e mezza di sera');
  assert.equal(dayTimeSentence(hm(22, 0)), 'Sono le dieci di notte');
  assert.equal(dayTimeSentence(0), 'È mezzanotte');
  assert.equal(dayTimeSentence(hm(23, 45)), 'È mezzanotte meno un quarto');
  assert.equal(dayTimeSentence(hm(1, 0)), "È l'una di notte");
});

test('le tappe della giornata', () => {
  assert.deepEqual(EVENTS.map(e => e.time), [420, 500, 750, 980, 1140, 1230]);
  assert.deepEqual(EVENTS.map(e => format12(e.time)), ['7:00', '8:20', '12:30', '4:20', '7:00', '8:30'], 'come sull\'orologio');
  assert.equal(format12(30), '12:30', 'mezzanotte e mezza');
  assert.equal(eventAt(hm(12, 30)).id, 'pranzo');
  assert.equal(eventAt(hm(0, 30)), null, 'mezzanotte e mezza non è il pranzo');
  assert.equal(partOf(hm(5, 55)).id, 'notte');
  assert.equal(partOf(hm(17, 59)).id, 'pomeriggio');
});

test("l'orologio a 12 ore fa avanzare o tornare indietro la giornata", () => {
  assert.equal(clockDelta(hm(11, 55), 5), 10, 'passare le 12 va avanti');
  assert.equal(clockDelta(5, hm(11, 55)), -10, 'e all\'indietro torna indietro');
  assert.equal(clockDelta(100, 160), 60);
});

test('alba e tramonto in Italia, con ora legale', () => {
  const near = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg}: ${a} vs ${b}`);
  const dec = sunTimes(new Date(2026, 11, 9));
  near(dec.rise, hm(7, 26), 10, 'alba di dicembre');
  near(dec.set, hm(16, 39), 10, 'tramonto di dicembre');
  const jun = sunTimes(new Date(2026, 5, 21));
  near(jun.rise, hm(5, 36), 10, 'alba di giugno');
  near(jun.set, hm(20, 48), 10, 'tramonto di giugno');
  assert.equal(isSummerTime(new Date(2026, 2, 28)), false);
  assert.equal(isSummerTime(new Date(2026, 2, 29)), true);
  assert.equal(isSummerTime(new Date(2026, 9, 24)), true);
  assert.equal(isSummerTime(new Date(2026, 9, 25)), false);
});

test('sole di giorno, luna di notte, alti a metà del loro giro', () => {
  const sun = { rise: hm(7, 0), set: hm(17, 0) };
  assert.ok(isDaytime(hm(12, 0), sun));
  assert.ok(!isDaytime(hm(20, 30), sun));
  assert.ok(Math.abs(skyHeight(hm(12, 0), sun) - 1) < 1e-9);
  assert.ok(Math.abs(skyHeight(0, sun) - 1) < 1e-9, 'la luna è in alto a mezzanotte');
  assert.ok(skyHeight(hm(7, 0), sun) < 0.01);
});

test("alba e tramonto solo andando avanti nel tempo", () => {
  const sun = { rise: hm(7, 25), set: hm(16, 40) };
  assert.equal(sunEvent(hm(8, 20), hm(7, 0) - hm(8, 20), sun), null, 'dalla scuola indietro alla colazione: niente tramonto');
  assert.equal(sunEvent(hm(7, 0), hm(1, 20), sun), 'sunrise');
  assert.equal(sunEvent(hm(12, 30), hm(6, 30), sun), 'sunset');
  assert.equal(sunEvent(hm(20, 30), hm(11, 30), sun), 'sunrise', 'passando la mezzanotte');
  assert.equal(sunEvent(hm(12, 0), 30, sun), null, 'resta giorno');
  assert.equal(sunEvent(hm(12, 0), 1440, sun), null, 'un giorno intero');
  assert.equal(sunEvent(hm(6, 0), hm(14, 0), sun), 'sunset', 'dalle 6 alle 20: alba e tramonto, conta il tramonto');
  assert.equal(sunEvent(hm(15, 0), hm(18, 0), sun), 'sunrise', 'dalle 15 alle 9 del giorno dopo: conta l\'alba');
  assert.equal(sunEvent(hm(7, 0), 25, sun), 'sunrise', 'proprio all\'alba');
  assert.equal(sunEvent(hm(7, 25), 30, sun), null, 'partendo dall\'alba non risorge');
});
