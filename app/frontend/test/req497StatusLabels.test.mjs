// REQ-497: a value saved without the accept tick reads "Provisional estimate"; one saved with "Accept and save" reads "Reviewed calculation".
import test from 'node:test';
import assert from 'node:assert/strict';
import * as real from '../src/lib/valueLabels.js';

const holds = (m) => m.statusLabel(false) === 'Provisional estimate' && m.statusLabel(true) === 'Reviewed calculation'
  && m.statusLabelOf('estimated') === 'Provisional estimate' && m.statusLabelOf('calculated') === 'Reviewed calculation';

test('REQ-497 must-fail: a stub with the older words is caught', () => {
  const stub = { statusLabel: (c) => (c ? 'Calculated' : 'Estimated'), statusLabelOf: (k) => k };
  assert.equal(holds(stub), false);
});

test('REQ-497 must-keep: the real labels, with internal keys unchanged, and the counts line', () => {
  assert.equal(holds(real), true);
  assert.equal(real.statusCounts(3, 2), '3 reviewed calculations · 2 provisional estimates');
  assert.equal(real.statusCounts(1, 1), '1 reviewed calculation · 1 provisional estimate');
});
