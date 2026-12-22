import test from 'node:test'; import assert from 'node:assert/strict';
import { waitDiscoverEnd, discoverEnded } from '../rowwalk.mjs';

test('REQ-1134: the wizard rows are walked only after the Discover run has ended', async () => {
  const states = [{ life_cycle_state: 'PENDING' }, { life_cycle_state: 'RUNNING' }, { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS' }];
  let asked = 0;
  const st = await waitDiscoverEnd({ runId: 7, getState: async () => states[asked++], sleep: async () => {}, pollMs: 1 });
  assert.equal(asked, 3);
  assert.equal(st.result_state, 'SUCCESS');
  assert.equal(discoverEnded({ life_cycle_state: 'RUNNING' }), false);
  assert.equal(discoverEnded({ life_cycle_state: 'INTERNAL_ERROR' }), true);
});

test('REQ-1134: a Discover run that never ends stops the walk red, naming the run', async () => {
  await assert.rejects(waitDiscoverEnd({ runId: 9, getState: async () => ({ life_cycle_state: 'RUNNING' }), sleep: async () => {}, pollMs: 10, timeoutMs: 30 }), /Discover run 9 did not end/);
});
