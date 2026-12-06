// REQ-806 W02 SE-6: the audit gate fails on high/critical advisories and on an audit that could not run, and passes a clean report.
const test = require('node:test');
const assert = require('node:assert/strict');

const load = () => import('../../scripts/audit-gate.mjs');
const report = (vulns) => JSON.stringify({ vulnerabilities: vulns, metadata: { vulnerabilities: { total: Object.keys(vulns).length } } });
const fake = (byDir) => (dir) => byDir[dir];

test('SE-6: a high or critical advisory fails the gate and is named (must-exclude)', async () => {
  const { gate } = await load();
  for (const severity of ['high', 'critical']) {
    const out = gate(['a', 'b'], 'high', fake({ a: report({}), b: report({ lodash: { severity, via: [{ title: 'Prototype pollution' }] } }) }));
    assert.equal(out.ok, false, severity);
    assert.deepEqual(out.results[1].blocking, [{ name: 'lodash', severity, via: ['Prototype pollution'] }]);
  }
});

test('SE-6: a clean report, or only moderate and low advisories, passes at the high level (must-keep)', async () => {
  const { gate } = await load();
  assert.equal(gate(['a'], 'high', fake({ a: report({}) })).ok, true);
  assert.equal(gate(['a'], 'high', fake({ a: report({ x: { severity: 'moderate', via: ['y'] }, z: { severity: 'low', via: [] } }) })).ok, true);
  assert.equal(gate(['a'], 'critical', fake({ a: report({ x: { severity: 'high', via: [] } }) })).ok, true);
  assert.equal(gate(['a'], 'moderate', fake({ a: report({ x: { severity: 'moderate', via: [] } }) })).ok, false);
});

test('SE-6: an audit that printed no JSON or reported an error fails the gate instead of passing silently (must-exclude)', async () => {
  const { gate } = await load();
  assert.equal(gate(['a'], 'high', fake({ a: 'npm ERR! network' })).ok, false);
  assert.equal(gate(['a'], 'high', fake({ a: JSON.stringify({ error: { summary: 'getaddrinfo ENOTFOUND registry' } }) })).results[0].error, 'getaddrinfo ENOTFOUND registry');
});

test('SE-6: the default targets are app, the frontend and the app shell web package, each with a lockfile', async () => {
  const fs = require('fs');
  const path = require('path');
  const { DEFAULT_DIRS } = await load();
  assert.equal(DEFAULT_DIRS.length, 3);
  for (const dir of DEFAULT_DIRS) assert.ok(fs.existsSync(path.join(dir, 'package-lock.json')), dir);
});
