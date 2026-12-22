const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../lib/rowGuards.js');

test('grant copy names the App identity', () => {
  assert.equal(G.grantTargetLabel({ servicePrincipal: 'sp-1' }), 'the App identity sp-1');
  assert.equal(G.grantTargetLabel(null), 'the App identity');
  assert.ok(!/admins/i.test(G.grantTargetLabel({ servicePrincipal: 'sp-1' })));
});
