// REQ-826: a launch refused for an unreadable table says to Request Access first or choose other tables.
const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./support/c23SecLaunch');

test('REQ-826: the refusal names Request Access first, or choosing other tables, and still names the table', async () => {
  const opts = { tables: ['main.s.orders', 'main.s.invoices'], scope: 'main.s', personProbe: 'denied', deniedTables: ['main.s.invoices'] };
  for (const route of ['/api/run/check', undefined]) {
    const got = await launch(route ? { ...opts, route } : opts);
    assert.equal(got.status, 403, got.text);
    const said = got.data.error || got.data.message || got.text;
    assert.match(said, /Request Access to each first, or choose other tables you can read/);
    assert.match(said, /main\.s\.invoices/);
  }
});

// REQ-826 / REQ-1454: the wizard launches on POST /api/inspire/plan/start, which must say the same thing as POST /api/run.
const planBody = (tables) => ({ warehouse_id: 'wh', inspire_database: 'main._inspire', business_name: 'Acme', profile_id: '',
  plan: { runs: [{ run_no: 1, name: 'Sales', tables }] }, params: { '02_inspire_database': 'main._inspire' } });
const planStart = (opts) => launch({ route: '/api/inspire/plan/start', ...opts, body: planBody(opts.tables) });

test('REQ-826: plan/start with unreadable tables answers the Request Access copy, not the SELECT sentence', async () => {
  const got = await planStart({ tables: ['main.s.orders', 'main.s.invoices'], unseenTables: ['main.s.orders', 'main.s.invoices'] });
  assert.equal(got.status, 403, got.text);
  const said = got.data.error || got.data.message || got.text;
  assert.match(said, /You cannot read 2 tables of this scope, so the run did not start\. Request Access to them first, or choose other tables you can read/);
  assert.doesNotMatch(said, /ask the owner for SELECT/);
  assert.deepEqual(got.jobs, []);
});

test('REQ-826: plan/start with every table readable still launches run 1 (must keep)', async () => {
  const got = await planStart({ tables: ['main.s.orders', 'main.s.invoices'] });
  assert.equal(got.status, 200, got.text);
  assert.ok(got.jobs.length > 0, 'a job was started');
});
