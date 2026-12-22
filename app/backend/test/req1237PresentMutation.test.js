// REQ-1237 (PRESENT): the run check never holds the request past its bound. The behaviour is in lib/runCheckJobs.js (req1237RunCheckJobs.test.js).
// This file adds the planted must-fail: a stub jobs object that waits for the slow check (no bound) is caught by the same check the real module passes.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createCheckJobs } = require('../lib/runCheckJobs');

const BOUND_MS = 30;
const SLOW_MS = 400;

// The check a jobs object must pass: a slow check answers pending (null) at the bound, well before the check itself ends.
async function slowCheckAnswersAtTheBound(jobs) {
  const start = () => new Promise((resolve) => setTimeout(() => resolve({ permissions: [] }), SLOW_MS));
  const t0 = Date.now();
  const got = await jobs.answer('system', start);
  assert.equal(got, null, 'the slow check did not answer pending at the bound');
  assert.ok(Date.now() - t0 < SLOW_MS / 2, `the ask waited ${Date.now() - t0} ms for the slow check`);
}

// Stub of runCheckJobs with the bound removed: every ask waits for the check to finish (the 504 the proxy returned).
const unboundedJobs = { answer: async (_key, start) => ({ value: await start() }) };

test('REQ-1237 must-keep: the real check jobs answer pending at the bound for a slow check', async () => {
  await slowCheckAnswersAtTheBound(createCheckJobs({ answerMs: BOUND_MS }));
});

test('REQ-1237 planted: a jobs stub with no bound is caught', async () => {
  await assert.rejects(() => slowCheckAnswersAtTheBound(unboundedJobs), /did not answer pending|waited/);
});
