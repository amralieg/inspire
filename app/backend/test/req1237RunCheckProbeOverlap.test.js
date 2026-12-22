const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./support/c23SecLaunch');

test('REQ-1237: the run check asks the capability probe while its reads are still running', async () => {
  const got = await launch({ route: '/api/run/check', tables: ['main.sales.a', 'main.sales.b'], scope: 'main.sales', layout: true, sqlMs: 400 });
  assert.equal(got.status, 200, got.text);
  const probe = got.calls.findIndex((c) => /jobs\/list/.test(c.path));
  const lastSql = got.calls.map((c) => c.path).lastIndexOf('/api/2.0/sql/statements');
  assert.ok(probe >= 0 && lastSql >= 0, `probe ${probe}, sql ${lastSql}`);
  assert.ok(probe < lastSql, `the probe (call ${probe}) came after the last read statement (call ${lastSql})`);
});
