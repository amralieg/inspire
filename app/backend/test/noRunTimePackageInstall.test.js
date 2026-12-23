const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const P = require('../lib/inspireJobParams');

const ROOT = path.join(__dirname, '..', '..');
const SHIPPED = ['inspire_discover.ipynb', 'inspire_generate.ipynb', 'dbx_inspire_ai_agent.ipynb', 'inspire_lib.py', path.join('agent', 'agent', 'inspire_lib.py')];

test('REQ-1480: a run installs nothing from a package repository: no job environment lists dependencies and no shipped notebook pip-installs', () => {
  for (const id of ['', 'cluster-1']) {
    const env = P.inspireJobEnvironments(id);
    for (const e of env.environments || []) assert.equal(e.spec.dependencies, undefined, 'job environment must not list dependencies');
  }
  for (const rel of SHIPPED) {
    const file = path.join(ROOT, rel);
    if (!fs.existsSync(file)) continue;
    assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /%pip\s+install|pip\s+install|pip\.main\(/, `${rel} installs a package at run time`);
  }
});
