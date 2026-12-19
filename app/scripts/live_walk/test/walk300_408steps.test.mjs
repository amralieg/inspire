import test from 'node:test'; import assert from 'node:assert/strict';
import { revokeSteps, regrantSteps } from '../walk300_408_steps.mjs';
// REQ-1229: the App SP can hold catalog-level grants that SHOW GRANTS on a table reports as inherited, so the hook must revoke at catalog level too.
const T = ['c.s.t1', 'c.s.t2'];
test('revokeSteps revokes the table, schema and catalog level grants', () => {
  const s = revokeSteps(T, 'sp-1');
  assert.ok(s.some((x) => /REVOKE ALL PRIVILEGES ON TABLE c\.s\.t1 /.test(x)));
  assert.ok(s.some((x) => /REVOKE .*SELECT.* ON SCHEMA c\.s FROM `sp-1`/.test(x)));
  assert.ok(s.some((x) => /REVOKE .*SELECT.* ON CATALOG c FROM `sp-1`/.test(x)));
});
test('regrantSteps restores the schema and catalog access each viewport starts with', () => {
  const s = regrantSteps(T, 'sp-1');
  assert.ok(s.some((x) => /GRANT .*SELECT.* ON SCHEMA c\.s TO `sp-1`/.test(x)));
  assert.ok(s.some((x) => /GRANT .*SELECT.* ON CATALOG c TO `sp-1`/.test(x)));
});
