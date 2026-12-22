const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../lib/rowGuards.js');

test('unreadable table is not accessible', () => {
  assert.equal(G.tableAccess({ ok: true }), 'Accessible');
  assert.equal(G.tableAccess({ ok: false, error: 'denied' }), 'Not accessible');
  assert.equal(G.tableAccess(null), 'Not accessible');
});
