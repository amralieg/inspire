const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../lib/rowGuards.js');

test('repair never swaps the chosen grouping', () => {
  assert.equal(G.repairKeepsGrouping('transaction_type', 'Global'), 'transaction_type');
  assert.equal(G.repairKeepsGrouping('', 'Global'), 'Global');
  assert.equal(G.repairKeepsGrouping('a', 'a'), 'a');
});
