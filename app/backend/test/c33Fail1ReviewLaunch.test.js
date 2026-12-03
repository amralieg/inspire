// REQ-762 (c33_fail1, RC7W-W1a-09): the wizard Review readability check (POST /api/run/check) and the launch (POST /api/run) are one check.
const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./support/c23SecLaunch');

test('REQ-762 (c33_fail1): the Review check and the launch refuse a scope with an unreadable table with the same refusal, naming the table', async () => {
  const opts = { tables: ['main.s.orders', 'main.s.invoices'], scope: 'main.s', personProbe: 'denied', deniedTables: ['main.s.invoices'] };
  const review = await launch({ ...opts, route: '/api/run/check' });
  const start = await launch(opts);
  for (const got of [review, start]) {
    assert.equal(got.status, 403, got.text);
    assert.deepEqual(got.data.unreadable, ['main.s.invoices']);
    assert.match(got.data.error || got.data.message || got.text, /You cannot read 1 table of this scope/);
  }
  assert.equal(review.text, start.text, 'one check: the same refusal at Review and at launch');
  assert.equal(start.jobs.length, 0);
});

test('REQ-762 (c33_fail2, RC7W-W1b-09): one Review check names every unreadable table the caller asked about, beyond the 50 names it can list', async () => {
  const tables = Array.from({ length: 60 }, (_, i) => `main.s.t${String(i).padStart(2, '0')}`);
  const review = await launch({ tables, scope: tables.join(','), personProbe: 'denied', deniedTables: tables, route: '/api/run/check' });
  assert.equal(review.status, 403, review.text);
  assert.equal(review.data.unreadable.length, 50, 'the message keeps its own bounded list');
  assert.deepEqual([...review.data.unreadable_all].sort(), tables);
});
