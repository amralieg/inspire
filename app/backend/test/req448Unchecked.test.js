const test = require('node:test');
const assert = require('node:assert');
const VT = require('../lib/valueTotals');

test('REQ-448: an estimate whose currency could not be checked against the range is not counted', () => {
  const cases = {
    a: { status: 'estimated', currency: 'XXX', verb: 'Save', amount: 5e6, check: { outside: null, unchecked: true } },
    b: { status: 'estimated', currency: 'USD', verb: 'Save', amount: 2e6, check: { outside: null } },
  };
  const v = VT.runValueOf(cases);
  assert.deepStrictEqual(v.totals.map((t) => t.currency), ['USD']);
  assert.strictEqual(v.excluded.reduce((s, e) => s + e.n, 0), 1);
});
