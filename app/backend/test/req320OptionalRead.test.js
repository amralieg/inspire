const test = require('node:test');
const assert = require('node:assert');
const I = require('../lib/inspireImplement');

test('REQ-320: a refused optional read degrades to its fallback', async () => {
  const out = await I.optionalRead(async () => { throw new Error('PERMISSION_DENIED: User does not have SELECT on table x'); }, ['none'], 'the shared registry read');
  assert.deepEqual(out, ['none']);
});

test('REQ-320: a failure that is not a refusal still raises, and a good read passes through', async () => {
  await assert.rejects(() => I.optionalRead(async () => { throw new Error('warehouse timed out'); }, []), /timed out/);
  assert.deepEqual(await I.optionalRead(async () => [1], []), [1]);
});
