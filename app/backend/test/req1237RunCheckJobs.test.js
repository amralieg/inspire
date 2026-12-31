// REQ-1237: the launch check never holds the request past its bound. A check that outlasts the bound answers null (pending) and goes on in the
// background; an ask with the same key joins it without a second start; a settled answer that may not be reused is dropped once collected.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createCheckJobs } = require('../lib/runCheckJobs');

test('REQ-1237: a slow check answers pending at the bound, the next ask joins it, and start runs once', async () => {
  const jobs = createCheckJobs({ answerMs: 30 });
  let starts = 0;
  let release;
  const start = () => { starts += 1; return new Promise((resolve) => { release = () => resolve({ permissions: [] }); }); };
  const t0 = Date.now();
  assert.equal(await jobs.answer('system', start), null);
  assert.ok(Date.now() - t0 < 1000, 'the ask waited far past its bound');
  const joined = jobs.answer('system', start, 1000);
  release();
  assert.deepEqual(await joined, { value: { permissions: [] } });
  assert.equal(starts, 1, 'the second ask started a new check');
});

test('REQ-1237: a fast check answers its value, and an unreusable answer is removed once collected', async () => {
  const jobs = createCheckJobs({ answerMs: 1000 });
  let starts = 0;
  const start = async () => { starts += 1; return { permissions: ['a'] }; };
  assert.deepEqual(await jobs.answer('k', start), { value: { permissions: ['a'] } });
  assert.equal(jobs.size(), 0);
  await jobs.answer('k', start);
  assert.equal(starts, 2, 'a collected refusal must be checked afresh');
});

test('REQ-1237: a reusable answer is kept and reused; a failing check answers its error', async () => {
  const jobs = createCheckJobs({ answerMs: 1000, reusable: () => true });
  let starts = 0;
  const start = async () => { starts += 1; return { permissions: [] }; };
  await jobs.answer('k', start);
  await jobs.answer('k', start);
  assert.equal(starts, 1);
  const bad = await createCheckJobs({ answerMs: 1000 }).answer('x', async () => { throw new Error('boom'); });
  assert.equal(bad.error.message, 'boom');
});
