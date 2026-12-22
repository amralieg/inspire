const test = require('node:test');
const assert = require('node:assert/strict');
const { spillLargeParams } = require('../lib/inspireJobParams');

test('REQ-617: a launch that cannot get under the 10,000 character limit is refused with the reason, not sent to Databricks', async () => {
  const params = { '02_inspire_database': 'main.inspire', big_number: 'x'.repeat(9500), other: 'y'.repeat(900) };
  await assert.rejects(spillLargeParams({ ...params, big_number: 12 , a: 'x'.repeat(9000), b: 'y'.repeat(1500), '02_inspire_database': '' }, async () => {}), (e) => e.statusCode === 400 && /10000/.test(e.message));
});

test('REQ-617: a launch that spills under the limit still goes through', async () => {
  const out = await spillLargeParams({ '02_inspire_database': 'main.inspire', a: 'x'.repeat(9500) }, async () => {}, () => 'ref1');
  assert.equal(out.inspire_params_ref, 'ref1');
});
