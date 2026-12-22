const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../lib/rowGuards.js');

test('deploy blocks on missing grants', () => {
  assert.deepEqual(G.deployBlocked(['t1', 't2'], ['t1']), { blocked: true, missing: ['t2'] });
  assert.deepEqual(G.deployBlocked(['t1'], ['t1', 't9']), { blocked: false, missing: [] });
});
