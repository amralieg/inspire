const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../lib/rowGuards.js');

test('history names are caught', () => {
  const commits = [{ sha: 'a1', message: 'fix', diff: '+Acme' }, { sha: 'b2', message: 'ok', diff: '+x' }];
  assert.deepEqual(G.historyNameHits(commits, ['acme']), ['a1']);
  assert.deepEqual(G.historyNameHits([commits[1]], ['acme']), []);
});
