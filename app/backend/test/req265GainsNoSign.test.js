const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const libUrl = pathToFileURL(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'lib', 'implementWizard.js')).href;

test('REQ-265: a Gains only rule with no sign takes the default movement, so no second radio group is asked', async () => {
  const w = await import(libUrl);
  assert.deepEqual(w.withMoneyRule({ a: 1 }, { rule: 'gains' }), { a: 1, money: {} });
  assert.deepEqual(w.withMoneyRule({}, { rule: 'gains', sign: 'positive' }).money, { rule: 'gains', sign: 'positive' });
  assert.deepEqual(w.withMoneyRule({}, { rule: 'losses' }).money, { rule: 'losses' });
});
