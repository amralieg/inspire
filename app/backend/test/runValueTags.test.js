const test = require('node:test');
const assert = require('node:assert/strict');
const { inspireJobTags } = require('../lib/inspireJobParams');

const COST = 'dbx_inspire_ai_discovery_cost_saved_thousands';
const STAKE = 'dbx_inspire_ai_provisional_value_at_stake_thousands';

test('REQ-629: a job carries discovery cost saved and value at stake in thousands; no value is 0, the cost is still the consultant figure', () => {
  const withValue = inspireJobTags({ runType: 'discovery', value: { atStake: 1500000, counts: { use_cases: 10, mvps: 1 } } });
  assert.equal(withValue[STAKE], '1500');
  assert.equal(withValue[COST], '35'); // (10 x 6 + 1 x 80) hours x 250 an hour
  const none = inspireJobTags({ runType: 'discovery', value: { counts: { use_cases: 4 } } });
  assert.equal(none[STAKE], '0');
  assert.equal(none[COST], '6');
});

function jobsClient(tags) {
  const updates = [];
  const dbFetch = async (host, token, path, options = {}) => {
    if (path.startsWith('/api/2.1/jobs/get')) return { ok: true, text: async () => JSON.stringify({ job_id: 7, settings: { tags } }) };
    updates.push({ path, body: JSON.parse(options.body) });
    tags = { ...tags, ...JSON.parse(options.body).new_settings.tags };
    return { ok: true, text: async () => '{}' };
  };
  return { dbFetch, updates };
}

test('REQ-629: a finished run writes both tags, keeps every other tag, and an unchanged number writes nothing; a changed value writes once more', async () => {
  const { refreshJobValueTags } = require('../lib/runValueTags');
  const { dbFetch, updates } = jobsClient({ dbx_inspire_ai_business: 'Acme', [COST]: '2', [STAKE]: '0' });
  const args = { dbFetch, host: 'h', token: 't', jobId: '7', counts: { use_cases: 10, mvps: 1 } };
  assert.equal(await refreshJobValueTags({ ...args, atStake: 1500000 }), true);
  assert.equal(updates.length, 1);
  assert.equal(updates[0].path, '/api/2.1/jobs/update');
  assert.equal(updates[0].body.job_id, 7);
  assert.deepEqual(updates[0].body.new_settings.tags, { dbx_inspire_ai_business: 'Acme', [COST]: '35', [STAKE]: '1500' });
  assert.equal(await refreshJobValueTags({ ...args, atStake: 1500000 }), false);
  assert.equal(updates.length, 1);
  assert.equal(await refreshJobValueTags({ ...args, atStake: 2500000 }), true);
  assert.equal(updates.length, 2);
  assert.equal(updates[1].body.new_settings.tags[STAKE], '2500');
});

test('REQ-629: two polls of the same terminal run refresh once', () => {
  const { firstRefresh } = require('../lib/runValueTags');
  assert.deepEqual([firstRefresh('55'), firstRefresh('55'), firstRefresh('56')], [true, false, true]);
});
