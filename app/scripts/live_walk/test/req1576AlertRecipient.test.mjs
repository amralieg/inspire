import test from 'node:test'; import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { chainOutputs, walkAlertEmail } from '../lifecyclePlan.mjs';
const { validateImplementSpec } = createRequire(import.meta.url)('../../../backend/lib/inspireImplement.js');
const spec = (outputs) => ({ use_case_id: 'AI041UC001', use_case_name: 'Lifecycle check', vibes: 'Add a dashboard and an alert', config: { warehouse_id: 'w1' }, outputs: { app: true, app_name: 'x', app_access: 'sp', ...outputs } });
const errorsOf = (r) => JSON.stringify(r.errors || r.error || r);
test('REQ-1576: the lifecycle dashboard and alert step names an alert recipient, so the submit is not refused', () => {
  assert.doesNotMatch(errorsOf(validateImplementSpec(spec(chainOutputs('walker@example.com')))), /alert needs at least one recipient/);
  for (const given of [true, undefined, '', 'not-an-email']) {
    const { alert_recipients: to } = chainOutputs(given);
    assert.equal(to.length, 1); assert.equal(typeof to[0], 'string');
    assert.doesNotMatch(errorsOf(validateImplementSpec(spec(chainOutputs(given)))), /alert (needs at least one recipient|recipient)/);
  }
});
test('REQ-1576: the alert recipient is the flag, else the env, else the signed-in workspace user, never a bare flag or a service identity', () => {
  assert.equal(walkAlertEmail('a@corp.com', 'b@corp.com', 'c@corp.com'), 'a@corp.com');
  assert.equal(walkAlertEmail(true, 'b@corp.com', 'c@corp.com'), 'b@corp.com');
  assert.equal(walkAlertEmail(undefined, undefined, 'c@corp.com'), 'c@corp.com');
  assert.equal(walkAlertEmail(true, '', '68c2baab-a743-4c1b-b3f9-d07af3154889'), '');
});
test('REQ-1576: L06b answers the Value at stake questions and L07 decides every unticked output, so neither is refused 400', async () => {
  const { valueAnswers, uninstallSpec } = await import('../lifecyclePlan.mjs');
  const { validateImplementSpec: check } = createRequire(import.meta.url)('../../../backend/lib/inspireImplement.js');
  const a = valueAnswers();
  assert.ok(a.drivers && a.currency && a.attribution_pct === 100);
  const un = check(uninstallSpec(spec({ app: true })));
  assert.equal(un.spec.uninstall, true);
  assert.deepEqual(un.spec.removed_outputs, { app: 'delete', dashboard: 'delete', genie_space: 'delete', alert: 'delete' });
});
