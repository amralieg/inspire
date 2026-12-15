import test from 'node:test'; import assert from 'node:assert/strict';
import { badResponseLine } from '../badResponse.mjs';
test('a bad response line carries the reason the server gave', () => {
  assert.equal(badResponseLine(400, 'POST', '/api/inspire/value/scope', '{"error":"Name the table"}'), '400 POST /api/inspire/value/scope :: {"error":"Name the table"}');
  assert.equal(badResponseLine(404, 'GET', '/x', ''), '404 GET /x');
  assert.ok(badResponseLine(500, 'GET', '/x', 'a'.repeat(900)).length < 260);
});
