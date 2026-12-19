import test from 'node:test'; import assert from 'node:assert/strict';
import { verdictValue } from '../mvpValueChecks.mjs';
const TITLE = 'Estimated, not promised. Based on calculated value of $89,460 a year over 365 customer signups (your data), so $245.10 per customer signup resolved; saved in go/inspire on 2026-12-18.';
test('REQ-484 must-keep: a priced chip with a counter passes both rows', () => {
  const v = verdictValue({ text: '$0 so far', title: TITLE });
  assert.equal(v.perCase.rag, 'PASS'); assert.equal(v.counter.rag, 'PASS');
  assert.equal(verdictValue({ text: '+$490.20', title: TITLE }).counter.rag, 'PASS');
});
test('REQ-484 must-fail: an MVP that never took the value is caught', () => {
  const v = verdictValue({ text: 'Value not set', title: '' });
  assert.equal(v.perCase.rag, 'FAIL'); assert.equal(v.counter.rag, 'FAIL');
  assert.equal(verdictValue({ text: '$0 so far', title: 'no pricing here' }).perCase.rag, 'FAIL');
  assert.equal(verdictValue({}).counter.rag, 'FAIL');
});
