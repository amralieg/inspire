const test = require('node:test');
const assert = require('node:assert/strict');
const { rowReadable, STILL_NO_ACCESS } = require('../../frontend/src/lib/accessRequestText.js');

test('REQ-799: a row turns Accessible only when its own read check says readable', () => {
  assert.equal(rowReadable({ results: [{ full_name: 'main.s', readable: true }] }, 'main.s'), true);
  assert.equal(rowReadable({ results: [{ full_name: 'main.s', readable: false }] }, 'main.s'), false);
  assert.equal(rowReadable({ results: [{ full_name: 'main.other', readable: true }] }, 'main.s'), false);
  assert.equal(rowReadable(null, 'main.s'), false);
  assert.match(STILL_NO_ACCESS, /Still no access/);
});
