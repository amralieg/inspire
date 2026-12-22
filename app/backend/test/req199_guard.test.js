const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../lib/rowGuards.js');

test('vibe grouping beats planned grouping', () => {
  assert.equal(G.resolveGrouping({ grouping: 'all' }, 'paymentMethod'), 'all');
  assert.equal(G.resolveGrouping({}, 'paymentMethod'), 'paymentMethod');
  assert.equal(G.resolveGrouping(null, 'paymentMethod'), 'paymentMethod');
});
