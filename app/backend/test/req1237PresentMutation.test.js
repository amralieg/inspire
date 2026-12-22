const test = require('node:test');
const assert = require('node:assert/strict');
const { createCheckJobs } = require('../lib/runCheckJobs');

async function answersWithinBound(jobs) {
  const never = () => new Promise(() => {});
  const got = await Promise.race([jobs.answer('system', never), new Promise((resolve) => setTimeout(() => resolve('HUNG'), 400))]);
  assert.equal(got, null, 'the check held the request past its bound');
}

const unbounded = { answer: async (_key, start) => ({ value: await start() }), size: () => 0 };

test('REQ-1237 must-keep: the real check jobs answer pending at the bound for a check that never settles', async () => {
  await answersWithinBound(createCheckJobs({ answerMs: 30 }));
});

test('REQ-1237 must-fail: a planted unbounded stub holds the request and the check catches it', async () => {
  await assert.rejects(() => answersWithinBound(unbounded), /held the request past its bound/);
});
