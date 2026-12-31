// REQ-803 R3: the run check's fixed serial or duplicated work. Against a workspace that answers a REST call in 200 ms and a SQL statement in 700 ms,
// a 1-schema pick asks the App's probe once, reads the Apps ACL once, reads effective permissions of the picked catalog only, and starts its
// first SQL statement inside 0.5 s.
const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./support/c23SecLaunch');

const tables = Array.from({ length: 50 }, (_v, i) => `main.s.t${i}`);
const path = (c) => new URL(`http://x${c.path}`).pathname;

test('REQ-803 R3: POST /api/run/check of one schema probes as the App once, reads the Apps ACL once, reads one catalog\'s permissions, and starts SQL inside 0.5 s', async () => {
  const got = await launch({ route: '/api/run/check', tables: [...tables, 'other.s.t0'], scope: 'main.s', layout: true, latency: { rest: 200, sql: 700 } });
  assert.equal(got.status, 200, got.text);
  const sql = got.calls.filter((c) => path(c) === '/api/2.0/sql/statements' && /LIMIT 0/.test(c.body.statement));
  const app = sql.filter((c) => c.token === 'sp-token');
  assert.equal(app.length, 1, `${app.length} App probe statements`);
  const acl = got.calls.filter((c) => /\/permissions\/apps\//.test(path(c)));
  assert.equal(acl.length, 1, `${acl.length} Apps ACL reads`);
  const cats = got.calls.filter((c) => /effective-permissions\/catalog\//.test(path(c)));
  assert.ok(cats.length <= 1, `${cats.length} catalog effective-permissions reads`);
  const during = got.calls.filter((c) => c.at >= got.sent); // mock time starts at the check's first workspace call
  const first = Math.min(...during.filter((c) => path(c) === '/api/2.0/sql/statements').map((c) => c.at)) - during[0].at;
  assert.ok(first < 500, `the first SQL statement started ${first} ms into the check`);
});

// REQ-C47-WALK-B4: a capability probe the workspace answers slowly must not hold the run check open; the check answers 200 with no capability results (pending) after its own 5 s bound, never a 504.
test('REQ-C47-WALK-B4: POST /api/run/check with a capability probe that takes 7 s answers 200 inside 6.5 s with no capabilities, not a 504', async () => {
  const got = await launch({ route: '/api/run/check', jobsListMs: 7000 });
  assert.equal(got.status, 200, got.text);
  assert.deepEqual(got.data.capabilities, []);
  assert.ok(got.ended - got.sent < 6500, `the check took ${got.ended - got.sent} ms`);
});
