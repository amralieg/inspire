// RC7W-W4-19: the use case table holds the old id (N01-U02) while the saved value or estimate may hold the display id (AI01-UC02), or the reverse;
// the run totals find the value under either form, so Build shows the money Review shows.
const test = require('node:test');
const assert = require('node:assert/strict');
const VT = require('../lib/valueTotals');

const yearly = { verb: 'AVOID RISK', calculated: true, currency: 'USD', total: { unit: 'USD', amount: 108000 }, parts: [{ id: 'risk_avoided', verb: 'AVOID RISK', amount: 108000 }] };
const saved = { version: 1, answers: { shape: 2, currency: 'USD', calculated: true }, yearly };

for (const [tableId, savedId] of [['N01-U02', 'AI01-UC02'], ['AI01-UC02', 'N01-U02']]) {
  test(`saved value under ${savedId} counts for the use case listed as ${tableId}`, () => {
    const got = VT.runOf({ ids: [tableId], saved: new Map([[savedId, saved]]), estimates: {}, noTable: new Set(), tables: { [tableId]: 'c.s.t' } });
    assert.equal(got.use_cases[tableId].status, 'calculated');
    assert.equal(got.use_cases[tableId].amount, 108000);
  });
}
