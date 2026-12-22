const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../lib/rowGuards.js');

test('company names are caught in files', () => {
  assert.deepEqual(G.nameHits({ 'a.js': 'hello Acme', 'b.js': 'ok' }, ['acme']), ['a.js']);
  assert.deepEqual(G.nameHits({ 'b.js': 'ok' }, ['acme']), []);
});
