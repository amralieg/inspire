import { test } from 'node:test';
import assert from 'node:assert/strict';
import { listVerdict, spec } from '../walk080.mjs';

const capped = { url: '/api/x', total: 10001, total_more: true, rows: 50, ms: 900 };
test('REQ-080 verdict: capped count and fast list pass', () => assert.deepEqual(listVerdict([capped], { rows: 1e7, shownMs: 4000 }), []));
test('REQ-080 verdict: an uncapped exact count over 10M rows fails', () =>
  assert.match(listVerdict([{ ...capped, total: 10000000, total_more: false }], { rows: 1e7, shownMs: 4000 })[0], /must answer total_more true/));
test('REQ-080 verdict: slow rows and no list answer fail', () => {
  assert.match(listVerdict([capped], { rows: 1e7, shownMs: 45000 }).join(), /took 45000 ms/);
  assert.match(listVerdict([], { rows: 1e7, shownMs: 1 })[0], /no list answer/);
});
test('REQ-080 spec names its row', () => assert.equal(spec.id, 'REQ-080'));
