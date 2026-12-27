import test from 'node:test';
import assert from 'node:assert/strict';
import { withBearer } from '../walklib.mjs';

test('REQ-1231: the SP bearer goes to the App host only, never to the dashboard workspace host', () => {
  assert.equal(withBearer('https://app.example/api/x', 'app.example', {}, 't').Authorization, 'Bearer t');
  assert.equal(withBearer('https://ws.example/workspaces', 'app.example', { a: 'b' }, 't').Authorization, undefined);
  assert.deepEqual(withBearer('https://ws.example/telemetry', 'app.example', { a: 'b' }, 't'), { a: 'b' });
});
