// REQ-803 R4: a scope holding more than the probe ceiling (5,000 tables) is refused at once with a message that names the cap, and runs no probe SQL.
const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./support/c23SecLaunch');

const tables = Array.from({ length: 5001 }, (_v, i) => `main.s.t${i}`);
const path = (c) => new URL(`http://x${c.path}`).pathname;

test('REQ-803 R4: POST /api/run/check on 5,001 tables runs no probe SQL, names the cap, and answers before one 1 s SQL statement could end', async () => {
  const got = await launch({ route: '/api/run/check', tables, scope: 'main.s', sqlMs: 1000 });
  assert.equal(got.status, 403, got.text);
  assert.equal(got.calls.filter((c) => path(c) === '/api/2.0/sql/statements' && /LIMIT 0/.test(String(c.body && c.body.statement))).length, 0);
  assert.match(got.data.message || got.text, /more than 5,000 tables/, got.text);
  const listed = got.calls.find((c) => path(c) === '/api/2.1/unity-catalog/tables').at; // the cap is known once the listing is asked for
  assert.ok(got.ended - listed < 1000, `${got.ended - listed} ms after the listing began`);
  assert.match(got.data.message || got.text, /pick schemas instead of the whole catalog/, got.text);
});
