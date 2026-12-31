import test from 'node:test'; import assert from 'node:assert/strict';
import { verdictStrategyDoc } from '../wcovVerdicts.mjs';

const names = ['Churn Prediction', 'Fraud Detection', 'Demand Forecast', 'Pricing Engine'];
const good = `Strategy overview. ${names.slice(0, 3).join('. ')}. ` + 'Value and plan for each use case. '.repeat(20);

test('ISSUE-STRATEGY-DOC-CHECK: a real strategy doc passes', () => {
  assert.equal(verdictStrategyDoc(good, names).rag, 'PASS');
});
test('ISSUE-STRATEGY-DOC-CHECK: fewer than 3 use cases needs all of them', () => {
  assert.equal(verdictStrategyDoc(good, names.slice(0, 2)).rag, 'PASS');
  assert.equal(verdictStrategyDoc(good, ['Churn Prediction', 'Other Case']).rag, 'FAIL');
});
test('ISSUE-STRATEGY-DOC-CHECK: empty doc fails', () => {
  const v = verdictStrategyDoc('', names); assert.equal(v.rag, 'FAIL'); assert.match(v.error, /chars/);
});
test('ISSUE-STRATEGY-DOC-CHECK: missing use case names fail', () => {
  const v = verdictStrategyDoc('Generic text. '.repeat(60) + names[0], names); assert.equal(v.rag, 'FAIL'); assert.match(v.error, /use case names/);
});
test('ISSUE-STRATEGY-DOC-CHECK: placeholder text fails', () => {
  for (const p of ['TODO', 'TBD', 'lorem ipsum', 'undefined', 'NaN', 'null', '{{value}}']) assert.equal(verdictStrategyDoc(`${good} ${p}`, names).rag, 'FAIL', p);
});
test('ISSUE-STRATEGY-DOC-CHECK: Genie Code fails', () => {
  assert.equal(verdictStrategyDoc(`${good} Built with Genie Code.`, names).rag, 'FAIL');
});
