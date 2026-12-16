import test from 'node:test'; import assert from 'node:assert/strict';
import { spec, refusedChips, REFUSAL } from '../walkchip_row.mjs';
test('CHIP01: answered chips pass', async () => {
  const a = { chips: ['a', 'b'], answers: [{ q: 'a', text: 'Open: 4' }, { q: 'b', text: 'Value 3M' }] };
  assert.deepEqual(await spec.expect(null, a), []);
});
test('CHIP01: a chip answered with the off-topic refusal fails', async () => {
  const a = { chips: ['a', 'b'], answers: [{ q: 'a', text: 'ok' }, { q: 'b', text: `x ${REFUSAL}` }] };
  assert.deepEqual(refusedChips(a.answers), ['b']);
  assert.equal((await spec.expect(null, a)).length, 1);
});
test('CHIP01: no chip on the App, or a chip that cannot be clicked, fails', async () => {
  assert.equal((await spec.expect(null, { chips: [], answers: [] })).length, 1);
  assert.equal((await spec.expect(null, { chips: ['a'], answers: [{ q: 'a', text: '', skipped: true }] })).length, 1);
});
