import { test } from 'node:test';
import assert from 'node:assert/strict';
import { explainedState } from '../src/explain.js';

test('REQ-399 an in-place Explain ends as an answer or a failed line, never stays busy', async () => {
  assert.deepEqual(await explainedState(async () => ({ text: 'Because the amount is high.' })), { state: 'done', text: 'Because the amount is high.' });
  assert.deepEqual(await explainedState(async () => undefined), { state: 'failed' });
  assert.deepEqual(await explainedState(async () => { throw new Error('network'); }), { state: 'failed' });
  assert.deepEqual(await explainedState(() => { throw new Error('sync'); }), { state: 'failed' });
});
