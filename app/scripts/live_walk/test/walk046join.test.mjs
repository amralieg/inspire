import test from 'node:test'; import assert from 'node:assert/strict';
import { submitOrJoin } from '../submitJoin.mjs';
test('a 409 still previewing joins the running build', async () => {
  const api = async () => ({ status: 409, ok: false, json: {}, text: '{"error":"spec v1 is still previewing; your edit applies after the current run"}' });
  assert.equal((await submitOrJoin(api, '/x', {})).joined, true);
});
test('a 409 still filling joins the running build', async () => {
  const api = async () => ({ status: 409, ok: false, json: {}, text: '{"error":"spec v2 is still filling; your edit applies after the current run"}' });
  assert.equal((await submitOrJoin(api, '/x', {})).joined, true);
});
test('a 200 submits, any other error throws', async () => {
  assert.equal((await submitOrJoin(async () => ({ status: 200, ok: true }), '/x', {})).joined, false);
  await assert.rejects(submitOrJoin(async () => ({ status: 500, ok: false, text: 'boom' }), '/x', {}), /submit 500 boom/);
  await assert.rejects(submitOrJoin(async () => ({ status: 409, ok: false, text: 'other' }), '/x', {}), /submit 409/);
});
import { buildState } from '../submitJoin.mjs';
test('a failed build of an older version is not the awaited build', () => {
  assert.equal(buildState({ st: 'failed', ver: 1 }, 2), 'wait');
  assert.equal(buildState({ st: 'failed', ver: 2 }, 2), 'failed');
  assert.equal(buildState({ st: 'ready', ver: 2 }, 2), 'ready');
  assert.equal(buildState({ st: 'ready', ver: 1 }, 2), 'wait');
});
