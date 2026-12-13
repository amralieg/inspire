// C36-W2-01: the launch check answers on a whole-catalog scope (1,435 tables in 21 catalogs) well inside the App proxy's request limit.
const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./support/c23SecLaunch');
const { LAUNCH_CHECK_MS, PREVIEW_CHECK_MS } = require('../lib/launchDeadline');

const CATALOGS = 21;
const SCHEMAS = 7;
const tables = Array.from({ length: 1435 }, (_v, i) => `c${i % CATALOGS}.s${i % SCHEMAS}.t${i}`);
const scope = Array.from({ length: CATALOGS }, (_v, i) => `c${i}`).join(',');
const path = (c) => new URL(`http://x${c.path}`).pathname;
// the schemas c<k> holds: every catalog holds the schemas s<i % 7> of its tables (i % 21 === k), so 7 schemas each
const schemasOf = (k) => new Set(tables.filter((t) => t.startsWith(`c${k}.`)).map((t) => t.split('.')[1])).size;
const onePass = Array.from({ length: CATALOGS }, (_v, k) => schemasOf(k)).reduce((a, b) => a + b, 0);

test('C36-W2-01: POST /api/run/check over 1,435 tables in 21 catalogs runs at most 200 SQL statements, lists the scope once, and ends inside 50 s', async () => {
  const started = Date.now();
  const got = await launch({ route: '/api/run/check', tables, scope, layout: true });
  assert.equal(got.status, 200, got.text);
  assert.ok(Array.isArray(got.data.permissions), got.text);
  const sql = got.calls.filter((c) => path(c) === '/api/2.0/sql/statements').length;
  assert.ok(sql <= 200, `${sql} SQL statements`);
  const listings = got.calls.filter((c) => path(c) === '/api/2.1/unity-catalog/tables').length;
  // schemaPlan lists each schema twice by design (browse + readable, ucReads.js:167/:173); the scope listing must reuse the readable one
  assert.ok(listings <= 2 * onePass, `${listings} table listings, two per schema is ${2 * onePass}`);
  assert.ok(Date.now() - started < 50000);
});

test('C36-W2-01: the launch check deadline is under the App proxy limit', () => {
  assert.ok(LAUNCH_CHECK_MS <= 50000);
});

test('C36-W2-01: a policied table at index 1,200 still refuses the check', async () => {
  const got = await launch({ route: '/api/run/check', tables, scope, layout: true, policied: [tables[1200]] });
  assert.match(got.text, /row filter|column mask/i, got.text);
});

// C65-CLS5K (REQ-793): 100 schemas of 50 tables (5,000) at a workspace that answers a REST call in 50 ms and a statement in 300 ms. The check read the
// 4,900 policies 16 at a time in slices and probed 12 statements fewer at a time, so it passed the App proxy's 120 s at real latencies (33 s here).
test('C65-CLS5K: POST /api/run/check over 5,000 tables in 100 schemas answers 200 inside 20 s, and still refuses a policied table', async () => {
  const big = Array.from({ length: 5000 }, (_v, i) => `c.s${i % 100}.t${i}`);
  const picked = Array.from({ length: 100 }, (_v, i) => `c.s${i}`).join(',');
  const started = Date.now();
  const got = await launch({ route: '/api/run/check', tables: big, scope: picked, layout: true, latency: { rest: 50, sql: 300 } });
  assert.equal(got.status, 200, got.text);
  assert.ok(Date.now() - started < 20000, `${Date.now() - started} ms`);
  const policies = got.calls.filter((c) => path(c).startsWith('/api/2.1/unity-catalog/policies/')).length;
  assert.equal(policies, 5000);
  const refused = await launch({ route: '/api/run/check', tables: big, scope: picked, layout: true, policied: [big[4321]] });
  assert.match(refused.text, /row filter|column mask/i, refused.text);
});

// REQ-793: the wizard's run check may wait longer than a launch's check, but still ends before the App proxy's 120 s.
test('REQ-793: the run check bound is above a launch check and under the App proxy limit', () => {
  assert.ok(PREVIEW_CHECK_MS > LAUNCH_CHECK_MS && PREVIEW_CHECK_MS < 120000);
});
