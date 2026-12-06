// REQ-811: use case ids are AIxxxUCyyy (AI001UC025); the older AIx-UCx and Nx-Ux ids still pass everywhere.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');
const U = require('../../shared/useCaseId.mjs');

test('validateUseCaseId accepts the new id and every older one, and rejects junk', () => {
  for (const id of ['AI001UC025', 'AI1000UC001', 'AI01-UC02', 'N01-U01', ' AI001UC025 ']) assert.equal(I.validateUseCaseId(id), id.trim());
  for (const bad of ['', 'AI001UC025; DROP', 'N01 U01', "AI001UC'1", '../x', 'AI001/UC1']) assert.throws(() => I.validateUseCaseId(bad), bad);
});

test('the shared id helper reads, builds and compares the new form beside the old ones', () => {
  assert.deepEqual(U.parseUseCaseId('AI001UC025'), { domain: 1, index: 25 });
  assert.deepEqual(U.parseUseCaseId('AI1000UC001'), { domain: 1000, index: 1 });
  assert.deepEqual(U.parseUseCaseId('N01-U02'), { domain: 1, index: 2 });
  assert.equal(U.parseUseCaseId('AI001UC'), null);
  assert.equal(U.buildUseCaseId(1, 25), 'AI001UC025');
  assert.equal(U.buildUseCaseId(1000, 1), 'AI1000UC001');
  assert.equal(U.displayId('AI001UC025'), 'AI001UC025');
  assert.deepEqual(U.storedForms('AI001UC025'), ['AI001UC025']);
  assert.ok(U.sameUseCaseId('AI001UC025', ' AI001UC025'));
});
