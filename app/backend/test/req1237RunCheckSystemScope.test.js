// REQ-1237: the launch check on a wide system scope answers 200 with a permissions array inside the App proxy's limit (50 s), never a hang or a 504.
// Real code path: the server process answers POST /api/run/check against a fake workspace that is slow (200 ms per REST call, 700 ms per SQL statement).
const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./support/c23SecLaunch');

const wide = Array.from({ length: 40 }, (_v, s) => Array.from({ length: 25 }, (_w, t) => `system.sch${s}.t${t}`)).flat();

test('REQ-1237: POST /api/run/check on a 1000-table system scope answers 200 with permissions in under 20 s', async () => {
  const got = await launch({ route: '/api/run/check', tables: wide, scope: 'system.information_schema', layout: true, latency: { rest: 200, sql: 700 } });
  assert.equal(got.status, 200, got.text);
  assert.ok(Array.isArray(got.data.permissions), `no permissions array: ${got.text.slice(0, 200)}`);
  assert.ok(!got.data.check_pending, 'the check is still pending');
  assert.ok(got.ended - got.sent < 20000, `the check took ${got.ended - got.sent} ms`);
});
