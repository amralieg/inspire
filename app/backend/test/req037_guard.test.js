const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../lib/rowGuards.js');

test('preflight refuses unreadable sources', () => {
  assert.deepEqual(G.preflightRefusals([{ name: 'b', readable: false }, { name: 'a', readable: true }, { name: 'c', readable: false }]), ['b', 'c']);
  assert.deepEqual(G.preflightRefusals([{ name: 'a', readable: true }]), []);
});
