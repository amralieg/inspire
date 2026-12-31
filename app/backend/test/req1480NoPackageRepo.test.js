const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../lib/inspireJobParams');

test('REQ-1480 a job environment keeps no package dependencies, so a run needs no package repository', () => {
  const change = P.inspireJobEnvironmentChange({ environments: [{ environment_key: 'Default', spec: { environment_version: P.INSPIRE_ENVIRONMENT_VERSION, dependencies: ['somepkg==1.0'] } }] });
  assert.ok(change);
  assert.equal(change.environments[0].spec.dependencies, undefined);
});

test('REQ-1480 an environment with no dependencies is left unchanged', () => {
  assert.equal(P.inspireJobEnvironmentChange({ environments: [{ environment_key: 'Default', spec: { environment_version: P.INSPIRE_ENVIRONMENT_VERSION } }] }), null);
});
