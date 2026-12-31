// REQ-1285 / REQ-1299 (ISS-C85-02): a refused run check (403 with permissions) is never reused, so the wizard asking again after a grant is
// checked afresh and Next unlocks; an answer with nothing to grant is reused for the next step. Same reuse rule as server.js (send.clear === true).
const test = require('node:test');
const assert = require('node:assert/strict');
const { createCheckJobs } = require('../lib/runCheckJobs');

const rule = { reusable: (send) => send.clear === true };

test('REQ-1285: a 403 answer with a permissions list is collected once and the next ask re-checks', async () => {
  const jobs = createCheckJobs({ answerMs: 1000, ...rule });
  const answers = [{ status: 403, permissions: [{ grant: 'SELECT' }], clear: false }, { status: 200, permissions: [], clear: true }];
  let starts = 0;
  const start = async () => answers[starts++];
  const first = await jobs.answer('scope', start);
  assert.equal(first.value.status, 403);
  assert.ok(first.value.permissions.length > 0);
  assert.equal(jobs.size(), 0, 'the refusal was kept for reuse');
  const second = await jobs.answer('scope', start);
  assert.equal(second.value.status, 200, 'after a grant the ask must see the new answer');
  assert.equal(starts, 2);
});

test('REQ-1285: a clear answer is reused for the next step without a new check', async () => {
  const jobs = createCheckJobs({ answerMs: 1000, ...rule });
  let starts = 0;
  const start = async () => { starts += 1; return { status: 200, permissions: [], clear: true }; };
  await jobs.answer('scope', start);
  const again = await jobs.answer('scope', start);
  assert.equal(again.value.status, 200);
  assert.equal(starts, 1);
});
