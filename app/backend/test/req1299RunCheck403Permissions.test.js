// REQ-1299 (ISS-C85-02): every 403 of POST /api/run/check carries a `permissions` array and the unreadable tables, so the wizard can show Permission Required / Request access.
const test = require('node:test');
const assert = require('node:assert/strict');
const { launch } = require('./support/c23SecLaunch');

const opts = { tables: ['main.s.orders', 'main.s.invoices'], scope: 'main.s', route: '/api/run/check' };

test('REQ-1299: a run check refused for tables the person cannot read answers 403 with a permissions array and the unreadable names', async () => {
  const got = await launch({ ...opts, personProbe: 'denied', deniedTables: ['main.s.invoices'] });
  assert.equal(got.status, 403, got.text);
  assert.ok(Array.isArray(got.data.permissions), `no permissions list in the 403: ${got.text.slice(0, 300)}`);
  assert.deepEqual(got.data.unreadable, ['main.s.invoices']);
  assert.equal(got.data.request, 'person');
});

test('REQ-1299: a run check refused because the App cannot read a table answers 403 with a permissions array naming a grant', async () => {
  const got = await launch({ ...opts, personProbe: 'ok', appDeniedTables: ['main.s.orders'] });
  if (got.status !== 403) return assert.fail(`expected 403, got ${got.status}: ${got.text.slice(0, 300)}`);
  assert.ok(Array.isArray(got.data.permissions) && got.data.permissions.length > 0, `no grant named: ${got.text.slice(0, 300)}`);
});

test('REQ-1299: a run check whose read plan finds a table unreadable answers 403 with the GRANT on that table as permissions', async () => {
  const got = await launch({ tables: ['main.s.orders'], scope: 'main.s.orders', unseenTables: ['main.s.orders'], route: '/api/run/check' });
  assert.equal(got.status, 403, got.text);
  assert.deepEqual(got.data.unreadable, ['main.s.orders']);
  assert.equal(got.data.request, 'person');
  assert.ok(Array.isArray(got.data.permissions) && got.data.permissions.length === 1, `no permissions list: ${got.text.slice(0, 300)}`);
  assert.ok(got.data.permissions[0].statements.some((s) => s.startsWith('GRANT SELECT ON TABLE `main`.`s`.`orders`')), got.text);
});
