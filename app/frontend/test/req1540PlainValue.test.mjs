import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plainDeepValue, plainWords, MAX_WORDS } from '../src/lib/valuePlain.js';

const money = (n) => `$${n}`;
const deep = { formula: 'NPV of savings with CAGR of 4% over the payback period, driven by tickets resolved times minutes saved times cost per minute across all support teams in every region', inputs: [{ name: 'Tickets', value: 10, source: 'data' }, { name: 'Rate', value: 2, source: 'model' }], low: 1, expected: 2, high: 3, cost: 4 };

test('REQ-1540: the deep value page uses plain words and short sentences', () => {
  const p = plainDeepValue(deep, money);
  for (const t of [p.headline, ...p.lines]) {
    assert.doesNotMatch(t, /\b(NPV|CAGR|ROI|EBITDA)\b/);
    for (const sentence of t.split(/(?<=[.;!?])\s+/)) assert.ok(sentence.split(' ').length <= MAX_WORDS, sentence);
  }
  assert.match(p.headline, /yearly growth/);
  assert.equal(plainDeepValue({}, money), null);
});
test('REQ-1540: plainWords leaves a short plain sentence unchanged', () => assert.equal(plainWords('Saves time.'), 'Saves time.'));
