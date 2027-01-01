import test from 'node:test'; import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { chainOutputs } from '../lifecyclePlan.mjs';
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
