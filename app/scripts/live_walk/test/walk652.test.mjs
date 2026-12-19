import { test } from 'node:test';
import assert from 'node:assert/strict';
import { stepFailures } from '../walk652.mjs';

test('REQ-652: a page with question, explainer and example passes', () => {
  assert.deepEqual(stepFailures({ question: 'Q?', explainer: 'Why.', example: 'For example: all records' }), []);
});
test('REQ-652: a page missing any of the three is named', () => {
  assert.deepEqual(stepFailures({ question: '', explainer: ' ', example: 'For example: ' }), ['no question', 'empty explainer', 'no example']);
});
