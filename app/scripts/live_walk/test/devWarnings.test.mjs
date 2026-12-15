import test from 'node:test';
import assert from 'node:assert/strict';
import { devPickFailures, labelProgress, waitEnabled } from '../devWarnings.mjs';

test('item 8: warning naming the schema and Next enabled passes', () => {
  assert.deepEqual(devPickFailures('c.dev_x looks like a dev schema; go/inspire advises production data.', 'dev_x', true), []);
});
test('item 8: missing warning, wrong name, or disabled Next fails', () => {
  assert.ok(devPickFailures('', 'dev_x', true).length >= 2);
  assert.ok(devPickFailures('other looks like a dev schema', 'dev_x', true).length === 1);
  assert.ok(devPickFailures('dev_x looks like a dev schema', 'dev_x', false).length === 1);
});
test('item 9: progress text parses n of N and rejects n > N or other text', () => {
  assert.deepEqual(labelProgress('Labelling tables: 3 of 12 tables'), { done: 3, total: 12 });
  assert.equal(labelProgress('Labelling tables: 13 of 12 tables'), null);
  assert.equal(labelProgress('Creating the run'), null);
});
test('item 8: waitEnabled waits for Next to unlock and is false when it stays locked', async () => {
  let n = 0;
  const sleep = async () => {};
  assert.equal(await waitEnabled(async () => ++n >= 4, { timeoutMs: 20000, stepMs: 2000, sleep }), true);
  assert.equal(await waitEnabled(async () => false, { timeoutMs: 20000, stepMs: 2000, sleep }), false);
});
