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
