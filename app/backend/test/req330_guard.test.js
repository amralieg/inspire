const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../lib/rowGuards.js');

test('genie answer is cleaned', () => {
  const raw = 'Asked Genie: For franchises, what is x\n| A | B |\n| 1 | 2 |\nA\tB\n1\t2';
  assert.equal(G.cleanGenieAnswer(raw), '| A | B |\n| 1 | 2 |');
  assert.equal(G.headersMatch(['a', 'b'], [1, 2]), true);
  assert.equal(G.headersMatch(['a', 'b', 'c'], [1, 2]), false);
});
