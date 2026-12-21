// REQ-1237 (High): the run check on a large scope took 42-43 s, close to the 50 s proxy limit, and hung the earlier fix's tests.
// The check answers within a fixed bound (`pending` once it passes), goes on in the background, and the next ask joins it: one workspace read set, never a second check.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createCheckJobs, ANSWER_MS } = require('../lib/runCheckJobs');
const { readFileSync } = require('node:fs');

const later = (ms, value) => new Promise((resolve) => setTimeout(() => resolve(value), ms));

test('REQ-1237: a check slower than the bound answers null (pending) inside the bound, and the next ask joins the same check', async () => {
  const jobs = createCheckJobs({ answerMs: 40 });
  let started = 0;
  const start = () => { started += 1; return later(150, { permissions: [] }); };
  const t0 = Date.now();
  assert.equal(await jobs.answer('k', start), null, 'the first ask is pending');
  assert.ok(Date.now() - t0 < 120, `the first ask waited ${Date.now() - t0} ms`);
  const got = await jobs.answer('k', start, 500);
  assert.deepEqual(got, { value: { permissions: [] } });
  assert.equal(started, 1, 'the second ask joined the check in flight');
});

test('REQ-1237: a refusal is removed once collected, so a check after a grant runs afresh; the bound is under the 50 s proxy limit', async () => {
  const jobs = createCheckJobs({ answerMs: 50 });
  let started = 0;
  await jobs.answer('k', async () => { started += 1; return { refused: true }; });
  await jobs.answer('k', async () => { started += 1; return { refused: false }; });
  assert.equal(started, 2);
  assert.ok(ANSWER_MS <= 15000, `the answer bound is ${ANSWER_MS} ms`);
});

test('REQ-1237: POST /api/run/check answers through the bounded jobs and a pending answer tells the wizard to ask again', () => {
  const src = readFileSync(require('node:path').join(__dirname, '../server.js'), 'utf8');
  assert.match(src, /runChecks\.answer\(runCheckKey\(req, params\)/);
  assert.match(src, /check_pending: true, retry_after_ms: 3000/);
});
