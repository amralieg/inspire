import test from 'node:test'; import assert from 'node:assert/strict';
import { expectOn, closeBrowser } from './dryRun.mjs'; import { UC_SELECT, tablesToTick, tickTables } from '../walkpick.mjs';
// Saved shape of the Data step (CatalogGrid rows: aria-label = full table name, none for an inaccessible row) and of the Results list (header "Select all" first).
const data = (rows) => `<table>${rows}</table>`;
const row = (n, ok) => `<tr><td>${ok ? `<label><input type="checkbox" aria-label="${n}"></label>` : ''}<span>${n}</span></td></tr>`;
const results = '<input type="checkbox" aria-label="Select all"><input type="checkbox" aria-label="Select Churn model"><input type="checkbox" aria-label="Select Basket size">';
const T = ['c.s.readable_orders', 'c.s.restricted_customers'];
const spec = (fn) => ({ expect: fn });
test.after(closeBrowser);
test('tablesToTick drops the unreadable table by full or short name', () => {
  assert.deepEqual(tablesToTick(T, 'restricted_customers'), ['c.s.readable_orders']);
  assert.deepEqual(tablesToTick(T, 'c.s.restricted_customers'), ['c.s.readable_orders']);
  assert.deepEqual(tablesToTick(T, ''), T);
});
test('must-keep: readable tables are ticked, the unreadable row has no checkbox', async () => {
  const html = data(row(T[0], true) + row(T[1], false));
  assert.equal(await expectOn(spec(async (p) => { await tickTables(p, T, 'restricted_customers'); return p.getByRole('checkbox', { name: T[0], exact: true }).isChecked(); }), html), true);
});
test('must-fail: ticking an unreadable table without --unreadable times out (the C87-W03-PICK failure)', async () => {
  const html = data(row(T[0], true) + row(T[1], false));
  await assert.rejects(expectOn(spec((p) => tickTables(p, T, '')), html));
});
test('must-fail: an unreadable table that shows a checkbox is reported', async () => {
  const html = data(row(T[0], true) + row(T[1], true));
  await assert.rejects(expectOn(spec((p) => tickTables(p, T, 'restricted_customers')), html), /unreadable table has a checkbox/);
});
test('UC_SELECT skips the Select all header; /^Select / counted it', async () => {
  assert.equal(await expectOn(spec((p) => p.getByRole('checkbox', { name: UC_SELECT }).count()), results), 2);
  assert.equal(await expectOn(spec((p) => p.getByRole('checkbox', { name: /^Select / }).count()), results), 3);
  assert.equal(await expectOn(spec((p) => p.getByRole('checkbox', { name: UC_SELECT }).first().getAttribute('aria-label')), results), 'Select Churn model');
});
