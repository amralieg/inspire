import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stepFailures, pageState, quickText, QUICK_MS } from '../walk652.mjs';

test('REQ-652: a page with question, explainer and example passes', () => {
  assert.deepEqual(stepFailures({ question: 'Q?', explainer: 'Why.', example: 'For example: all records' }), []);
});
test('REQ-652: a page missing any of the three is named', () => {
  assert.deepEqual(stepFailures({ question: '', explainer: ' ', example: 'For example: ' }), ['no question', 'empty explainer', 'no example']);
});
test('REQ-652: a page still loading is not judged; an error page names its message', () => {
  assert.equal(pageState({ loading: 1, question: 0, alert: '' }), 'loading');
  assert.equal(pageState({ loading: 0, question: 0, alert: '' }), 'loading');
  assert.equal(pageState({ loading: 0, question: 1, alert: '' }), 'ready');
  assert.equal(pageState({ loading: 0, question: 0, alert: 'Could not read data' }), 'error');
});
test('REQ-652: an absent node costs a short timeout, not the 30 s default', async () => {
  let seen;
  const loc = { first: () => ({ innerText: async (o) => { seen = o; throw new Error('timeout'); } }) };
  assert.equal(await quickText(loc), '');
  assert.deepEqual(seen, { timeout: QUICK_MS });
  assert.ok(QUICK_MS <= 2000);
});
