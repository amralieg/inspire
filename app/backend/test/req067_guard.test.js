const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../lib/rowGuards.js');

test('currencies stay apart and match Genie', () => {
  const rows = [{ amount: 5, currency: 'USD' }, { amount: 7, currency: 'EUR' }, { amount: 3, currency: 'USD' }, { amount: null, currency: 'USD' }];
  assert.deepEqual(G.moneyByCurrency(rows), { USD: 8, EUR: 7 });
  assert.equal(G.moneyReconciles(rows, { USD: 8, EUR: 7 }), true);
  assert.equal(G.moneyReconciles(rows, { USD: 15 }), false);
});
