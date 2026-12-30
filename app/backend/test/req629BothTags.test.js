// REQ-629: both value tags are refreshed from the run's latest numbers, not just the value at stake: more use cases found changes the cost saved.
const test = require('node:test');
const assert = require('node:assert/strict');
const { refreshJobValueTags, COST_TAG, STAKE_TAG } = require('../lib/runValueTags');

function jobsClient(tags) {
  const updates = [];
  const dbFetch = async (host, token, path, options = {}) => {
    if (path.startsWith('/api/2.1/jobs/get')) return { ok: true, text: async () => JSON.stringify({ job_id: 7, settings: { tags } }) };
    updates.push(JSON.parse(options.body).new_settings.tags);
    tags = { ...tags, ...JSON.parse(options.body).new_settings.tags };
    return { ok: true, text: async () => '{}' };
  };
  return { dbFetch, updates };
}
const run = (c, args) => refreshJobValueTags({ dbFetch: c.dbFetch, host: 'h', token: 't', jobId: 7, ...args });

test('REQ-629 must-keep: a run with more use cases rewrites the cost tag while the value tag stays, and other tags are kept', async () => {
  const c = jobsClient({ team: 'x', [STAKE_TAG]: '1500', [COST_TAG]: '6' });
  assert.equal(await run(c, { atStake: 1500000, counts: { use_cases: 10, mvps: 1 } }), true);
  assert.deepEqual(c.updates[0], { team: 'x', [STAKE_TAG]: '1500', [COST_TAG]: '35' });
});

test('REQ-629 must-fail guard: the same numbers twice write nothing the second time, so an update means a number changed', async () => {
  const c = jobsClient({});
  assert.equal(await run(c, { atStake: 2000000, counts: { use_cases: 4 } }), true);
  assert.equal(await run(c, { atStake: 2000000, counts: { use_cases: 4 } }), false);
  assert.equal(c.updates.length, 1);
});
