// REQ-554: the AI status in the header counts every call whose server handler asks the chat model. describe-focus (REQ-612) did, but was not listed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { isAiRoute, trackAi, aiStatus, aiLabel } from '../src/lib/aiStatus.js';

test('REQ-554: describe-focus (with its query string) is an AI route', () => {
  assert.equal(isAiRoute('/api/inspire/implement/describe-focus?warehouse_id=wh1'), true);
});

test('REQ-554: the AI status shows working while describe-focus is pending and unavailable after it fails', async () => {
  let release;
  const pending = trackAi('/api/inspire/implement/describe-focus?warehouse_id=wh1', () => new Promise((_, reject) => { release = reject; }));
  assert.equal(aiLabel(aiStatus()), 'working');
  release(new Error('model unavailable'));
  await assert.rejects(pending, /model unavailable/);
  assert.equal(aiLabel(aiStatus()), 'unavailable');
  await trackAi('/api/inspire/value/estimate', async () => 'ok');
  assert.equal(aiLabel(aiStatus()), 'ready');
});

test('REQ-554 must-keep: a route that does not ask the model is never counted', async () => {
  assert.equal(isAiRoute('/api/defaults'), false);
  assert.equal(isAiRoute('/api/inspire/implement/describe-focus-extra'), false);
  let ran = false;
  await trackAi('/api/defaults', async () => { ran = true; });
  assert.equal(ran, true);
  assert.equal(aiStatus().inFlight, 0);
});
