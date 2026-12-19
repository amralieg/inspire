'use strict';
// REQ-597: the walk verdict must not pass on a collapsed Advanced section (empty heading text) and must pass on a real dialog.
const test = require('node:test');
const assert = require('node:assert/strict');

const good = { heads: ['For the App: grant'], groups: [{ line: 'main: READ METADATA, SELECT', tables: [] }], sql: ['GRANT USE CATALOG ON CATALOG c TO `sp`;'] };
test('T-597: a real dialog passes', async () => {
  const { dialogFailures } = await import('../../scripts/live_walk/walk597Verdict.mjs');
  assert.deepEqual(dialogFailures(good), []);
});
test('T-597: empty heading and empty SQL (Advanced read while collapsed) fail', async () => {
  const { dialogFailures } = await import('../../scripts/live_walk/walk597Verdict.mjs');
  const f = dialogFailures({ ...good, heads: [''], sql: [''] });
  assert.equal(f.length, 2);
  assert.match(f[0], /collapsed/);
});
test('T-597: a bare id in the heading fails', async () => {
  const { dialogFailures } = await import('../../scripts/live_walk/walk597Verdict.mjs');
  assert.equal(dialogFailures({ ...good, heads: ['For aff2b409-cc1d-4644: grant'] }).length, 1);
});
