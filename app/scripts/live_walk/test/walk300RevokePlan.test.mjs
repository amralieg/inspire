import { test } from 'node:test';
import assert from 'node:assert/strict';
import { revokeSteps, restoreCatalogStep } from '../revokePlan.mjs';
const T = ['c.s.a', 'c.s.b', 'c.s.d'];
test('REQ-229 revoke plan removes the inherited catalog SELECT as well as table and schema grants', () => {
  const s = revokeSteps(T, 'sp-1');
  assert.ok(s.some((x) => /^REVOKE SELECT ON CATALOG c FROM `sp-1`$/.test(x)));
  assert.ok(s.some((x) => /^REVOKE SELECT ON SCHEMA c\.s FROM `sp-1`$/.test(x)));
  assert.equal(s.filter((x) => /ON TABLE/.test(x)).length, 3);
});
test('REQ-229 the catalog grant is restored after the walk', () => assert.equal(restoreCatalogStep(T, 'sp-1'), 'GRANT SELECT ON CATALOG c TO `sp-1`'));
