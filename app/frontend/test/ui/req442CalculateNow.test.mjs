// REQ-442: Calculate now saves the current answers with calculated false (a Provisional estimate) through the one shared save, and a provisional save is not a calculated value.
import test from 'node:test';
import assert from 'node:assert/strict';
import { saveAnswers, ANSWERS_ROUTE } from '../../src/lib/calculatedValue.js';
import { isCalculated } from '../../src/lib/valueBulk.js';

test('REQ-442: Calculate now PUTs the current answers unchanged with calculated false on the same route as Accept and save', async () => {
  const calls = [];
  const reply = { version: 1, yearly: { calculated: false, total: { unit: 'USD', amount: 250000 } } };
  const answers = { shape: 2, calculated: false, drivers: { a: 1 } };
  const got = await saveAnswers(async (route, body) => { calls.push([route, body]); return reply; }, { inspireDatabase: 'c.s', warehouseId: 'w', sessionId: 3 }, 'N01-U01', 'c.s.t', answers);
  assert.equal(got, reply);
  assert.equal(calls[0][0], ANSWERS_ROUTE);
  assert.deepEqual(calls[0][1].answers, answers);
  assert.equal(calls[0][1].answers.calculated, false);
});

test('REQ-442 (must-keep): a provisional save is not a calculated value, so the bulk run still values it', () => {
  assert.equal(isCalculated({ answers: { shape: 2, calculated: false }, yearly: { calculated: false, total: { unit: 'USD', amount: 250000 } } }), false);
});
