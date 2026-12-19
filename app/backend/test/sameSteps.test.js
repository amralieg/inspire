// REQ-649 walk helper: step signatures collapse data-driven repeats and expose a structural difference between the two table-choice paths.
const test = require('node:test'); const assert = require('node:assert');
const load = () => import('../../scripts/live_walk/sameSteps.mjs');
test('repeated rows collapse, so row counts do not differ', async () => {
  const { signatureOf } = await load();
  const row = { tag: 'li', data: ['data-row'] };
  assert.deepEqual(signatureOf([{ tag: 'div', data: [] }, row, row, row]), signatureOf([{ tag: 'div', data: [] }, row]));
});
test('a changed element shows as a difference', async () => {
  const { signatureOf, diffSignatures } = await load();
  const a = signatureOf([{ tag: 'div', data: [] }, { tag: 'button', data: ['data-x'] }]);
  const b = signatureOf([{ tag: 'div', data: [] }, { tag: 'button', data: ['data-y'] }]);
  assert.equal(diffSignatures(a, a).length, 0);
  assert.equal(diffSignatures(a, b).length, 2);
});
test('chromeLabels drops data labels with digits', async () => {
  const { chromeLabels } = await load();
  assert.deepEqual(chromeLabels(['Next', 'Next', 'Orders 12', 'Back']), ['Back', 'Next']);
});
