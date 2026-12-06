// REQ-803: a catalog of thousands of tables answers with a settled state from its own grants (no per-table scan); the App holding only
// USE CATALOG says "its schemas decide" so the grid never leaves the row on Checking access.
const test = require('node:test');
const assert = require('node:assert/strict');
const { spGrantedCatalogs, grantedCatalogList, inspireStateOf } = require('../lib/spCatalogs');

const reply = (body) => ({ ok: true, status: 200, text: async () => JSON.stringify(body) });

test('REQ-803: a USE CATALOG-only catalog with 5000 tables settles at once, without reading any table', async () => {
  const paths = [];
  const dbFetch = async (_host, _token, path) => {
    paths.push(path);
    if (/effective-permissions\/catalog\/big/.test(path)) return reply({ privilege_assignments: [{ principal: 'sp', privileges: [{ privilege: 'USE_CATALOG' }] }] });
    if (/\/tables/.test(path)) return reply({ tables: Array.from({ length: 5000 }, (_, i) => ({ name: `t${i}`, full_name: `big.s${i % 60}.t${i}` })) });
    return reply({});
  };
  const started = Date.now();
  const granted = await spGrantedCatalogs(dbFetch, 'h', 't', 'sp', { items: [{ name: 'big' }], truncated: false });
  const [row] = grantedCatalogList([{ name: 'big', readable: true }], granted);
  assert.ok(Date.now() - started < 2000, 'answers within a bound');
  assert.equal(paths.filter((p) => /\/tables/.test(p)).length, 0, 'no per-table scan');
  assert.equal(row.schemas_decide, true, 'the row says its schemas decide');
  assert.equal(inspireStateOf({ name: 'big' }, granted).schemas_decide, true);
});
