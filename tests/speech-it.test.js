import test from 'node:test';
import assert from 'node:assert/strict';
import { timeSentence, numberWords } from '../js/core/speech-it.js';

test('ore intere', () => {
  assert.equal(timeSentence(3, 0), 'Sono le tre');
  assert.equal(timeSentence(1, 0), "È l'una");
  assert.equal(timeSentence(12, 0), 'Sono le dodici');
});

test('mezze e quarti', () => {
  assert.equal(timeSentence(3, 15), 'Sono le tre e un quarto');
  assert.equal(timeSentence(3, 30), 'Sono le tre e mezza');
  assert.equal(timeSentence(1, 30), "È l'una e mezza");
  assert.equal(timeSentence(3, 45), 'Sono le quattro meno un quarto');
  assert.equal(timeSentence(12, 45), "È l'una meno un quarto");
  assert.equal(timeSentence(11, 45), 'Sono le dodici meno un quarto');
});

test('cinque minuti', () => {
  assert.equal(timeSentence(3, 5), 'Sono le tre e cinque');
  assert.equal(timeSentence(3, 20), 'Sono le tre e venti');
  assert.equal(timeSentence(3, 25), 'Sono le tre e venticinque');
  assert.equal(timeSentence(3, 35), 'Sono le tre e trentacinque');
  assert.equal(timeSentence(3, 40), 'Sono le quattro meno venti');
  assert.equal(timeSentence(3, 50), 'Sono le quattro meno dieci');
  assert.equal(timeSentence(3, 55), 'Sono le quattro meno cinque');
  assert.equal(timeSentence(12, 55), "È l'una meno cinque");
});

test('minuti singoli', () => {
  assert.equal(timeSentence(3, 1), 'Sono le tre e un minuto');
  assert.equal(numberWords(21), 'ventuno');
  assert.equal(numberWords(23), 'ventitré');
  assert.equal(numberWords(28), 'ventotto');
  assert.equal(numberWords(38), 'trentotto');
  assert.equal(numberWords(41), 'quarantuno');
  assert.equal(numberWords(58), 'cinquantotto');
  assert.equal(numberWords(17), 'diciassette');
});
