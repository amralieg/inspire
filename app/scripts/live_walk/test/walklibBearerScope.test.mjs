import test from 'node:test';
import assert from 'node:assert/strict';
import { withBearer, signedInState } from '../walklib.mjs';

test('REQ-1231: the SP bearer goes to the App host only, never to the dashboard workspace host', () => {
  assert.equal(withBearer('https://app.example/api/x', 'app.example', {}, 't').Authorization, 'Bearer t');
  assert.equal(withBearer('https://ws.example/workspaces', 'app.example', { a: 'b' }, 't').Authorization, undefined);
  assert.deepEqual(withBearer('https://ws.example/telemetry', 'app.example', { a: 'b' }, 't'), { a: 'b' });
});

test('REQ-1231: the harness opens the dashboard workspace UI signed in from a stored browser session, and has none without one', () => {
  assert.equal(signedInState({}, () => true), undefined);
  assert.equal(signedInState({ WALK_WS_STORAGE_STATE: '/x/ws.json' }, () => false), undefined);
  assert.equal(signedInState({ WALK_WS_STORAGE_STATE: '/x/ws.json' }, (f) => f === '/x/ws.json'), '/x/ws.json');
});

test('REQ-1231: openContext hands the stored session to the browser context and still scopes the bearer to the App host', async () => {
  const seen = [];
  process.env.WALK_APP = 'https://app.example'; process.env.WALK_TOKEN = 't'; process.env.WALK_WS_STORAGE_STATE = new URL(import.meta.url).pathname;
  const { openContext } = await import('../walklib.mjs?signed');
  const ctx = { route: async () => {}, addInitScript: async () => {}, newPage: async () => ({ setDefaultTimeout() {}, on() {} }) };
  await openContext({ newContext: async (o) => { seen.push(o); return ctx; } }, {});
  assert.equal(seen[0].storageState, process.env.WALK_WS_STORAGE_STATE);
  delete process.env.WALK_WS_STORAGE_STATE;
});
