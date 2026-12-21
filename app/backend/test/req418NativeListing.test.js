// REQ-418, REQ-803: the native row filter / column mask check of a launch's tables reads each schema's listing once (shared with the scope
// listing), not one table info per table; a table the listing does not carry still reads its own info.
const test = require('node:test');
const assert = require('node:assert/strict');
const { createSourceAccess } = require('../lib/sourceAccess');

const SP = 'sp-token';
const PERSON = 'person-token';
const reply = (status, body) => ({ ok: status < 400, status, text: async () => JSON.stringify(body) });
const names = Array.from({ length: 50 }, (_, i) => `t${i}`);
const TABLES = names.map((n) => `main.sales.${n}`);

function setup(listing) {
  const calls = [];
  const dbFetch = async (host, token, path) => {
    calls.push(path);
    if (path.includes('/policies/table/')) return reply(200, {});
    if (path.startsWith('/api/2.1/unity-catalog/tables?')) return listing ? reply(200, { tables: listing }) : reply(404, {});
    if (path.includes('/unity-catalog/tables/')) return reply(200, { full_name: decodeURIComponent(path.split('/tables/')[1]) });
    return reply(404, {});
  };
  const SA = createSourceAccess({ executeSql: async () => [], sqlResultToObjects: (r) => r, dbFetch, appToken: async () => SP, logger: { warn: () => {} } });
  const req = { dbHost: 'https://ws.example', dbToken: PERSON, dbTokenKind: 'person', headers: { 'x-forwarded-access-token': PERSON } };
  return { SA, req, calls };
}

test('50 tables of one schema: native row filters and masks come from one schema listing, with no table-info read per table (fail before: 50 reads)', async () => {
  const listing = names.map((name, i) => (i === 7 ? { name, row_filter: { function_name: 'f' } } : i === 9 ? { name, columns: [{ name: 'c', mask: { function_name: 'm' } }] } : { name, columns: [{ name: 'c' }] }));
  const { SA, req, calls } = setup(listing);
  const out = await SA.sourceAccess(req, 'wh1', TABLES);
  assert.deepEqual(out.policied.sort(), [TABLES[7], TABLES[9]].sort());
  assert.equal(calls.filter((c) => /\/unity-catalog\/tables\/[^?]/.test(c)).length, 0, 'no per-table info read');
  assert.equal(calls.filter((c) => c.startsWith('/api/2.1/unity-catalog/tables?')).length, 1, 'one listing');
});

test('a failed listing falls back to each table\'s own info read (the filter is still found)', async () => {
  const { SA, req, calls } = setup(null);
  const out = await SA.sourceAccess(req, 'wh1', TABLES.slice(0, 2));
  assert.deepEqual(out.policied, []);
  assert.equal(calls.filter((c) => /\/unity-catalog\/tables\/[^?]/.test(c)).length, 2);
});
