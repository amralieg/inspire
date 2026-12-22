const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../lib/rowGuards.js');

test('asked grouping survives the build', () => {
  assert.equal(G.groupingForBuild('transaction_type', 'all'), 'transaction_type');
  assert.equal(G.groupingForBuild('all', 'all'), 'all');
  assert.equal(G.groupingForBuild('', 'region'), 'region');
});
