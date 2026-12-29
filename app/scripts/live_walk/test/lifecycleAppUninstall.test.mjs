import test from 'node:test';
import assert from 'node:assert/strict';
import { APP_UNINSTALL_STEP, appUninstallVerdict, finalCutVerdict, REQUIRED } from '../lifecyclePlan.mjs';

test('REQ-AUD-09: the full-app uninstall step passes only when no use case is built and none shares an App', () => {
  assert.equal(APP_UNINSTALL_STEP.id, 'L08-uninstall-app');
  assert.equal(appUninstallVerdict({ items: [{ use_case_id: 'A', built: false }], shared: [] }).rag, 'PASS');
  assert.match(appUninstallVerdict({ items: [{ use_case_id: 'A', built: true }], shared: [] }).failures.join(), /A is still built/);
  assert.match(appUninstallVerdict({ items: [], shared: [{ session_id: '1', use_case_id: 'B' }] }).failures.join(), /B still shares an App/);
  assert.equal(appUninstallVerdict(null).rag, 'FAIL');
});

test('REQ-AUD-09: the final cut fails when the full-app uninstall step did not pass', () => {
  const pass = REQUIRED.map((id) => ({ id, rag: 'PASS' }));
  const tables = { id: 'L00-tables', rag: 'PASS' };
  assert.equal(finalCutVerdict(pass, [tables, { id: 'L08-uninstall-app', rag: 'PASS' }]).rag, 'PASS');
  assert.match(finalCutVerdict(pass, [tables, { id: 'L08-uninstall-app', rag: 'FAIL' }]).failures.join(), /L08-uninstall-app is FAIL/);
});
