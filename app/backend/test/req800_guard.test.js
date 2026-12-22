const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../lib/rowGuards.js');

test('uninstall leaves nothing running', () => {
  assert.deepEqual(G.lifecycleLeftovers([], []), []);
  assert.deepEqual(G.lifecycleLeftovers(['base'], ['base', { id: 'job1', running: true }, { id: 'app', running: false }]), ['job1']);
});
