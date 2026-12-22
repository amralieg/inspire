import test from 'node:test';
import assert from 'node:assert/strict';
import { formulaBoxesOf } from '../src/lib/formulaBoxes.js';

test('REQ-772: before the later steps exist, an unreached box names a real next step, never step 0', () => {
  const plan = { drivers: [{ id: 'risk_avoided', label: 'Risk', verb: 'AVOID RISK' }] };
  const answers = { currency: 'USD', drivers: { risk_avoided: { on: true } } };
  const bs = formulaBoxesOf({ plan, answers, yearly: null, status: 'ok', steps: ['data', 'kinds'], current: 'data' });
  const v = bs.find((b) => b.id === 'value');
  assert.equal(v.text, '?');
  assert.doesNotMatch(v.sub, /step 0/);
  assert.equal(v.sub, 'step 3');
});
