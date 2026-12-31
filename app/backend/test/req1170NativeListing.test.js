const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { plantCopy } = require('../../frontend/test/support/mutatedCopy.cjs');

const LIB = path.join(__dirname, '..', 'lib');
const SP = 'sp-token';
const PERSON = 'person-token';
const reply = (status, body) => ({ ok: status < 400, status, text: async () => JSON.stringify(body) });
const names = Array.from({ length: 50 }, (_, i) => `t${i}`);
const TABLES = names.map((n) => `main.sales.${n}`);
const LISTING = names.map((name, i) => (i === 7 ? { name, row_filter: { function_name: 'f' } } : { name, columns: [{ name: 'c' }] }));

async function launch(modulePath) {
  const calls = [];
  const dbFetch = async (host, token, p) => {
    calls.push(p);
    if (p.includes('/policies/table/')) return reply(200, {});
    if (p.startsWith('/api/2.1/unity-catalog/tables?')) return reply(200, { tables: LISTING });
    if (p.includes('/unity-catalog/tables/')) return reply(200, { full_name: decodeURIComponent(p.split('/tables/')[1]) });
    return reply(404, {});
  };
  const { createSourceAccess } = require(modulePath);
  const SA = createSourceAccess({ executeSql: async () => [], sqlResultToObjects: (r) => r, dbFetch, appToken: async () => SP, logger: { warn: () => {} } });
  const req = { dbHost: 'https://ws.example', dbToken: PERSON, dbTokenKind: 'person', headers: { 'x-forwarded-access-token': PERSON } };
  const out = await SA.sourceAccess(req, 'wh1', TABLES);
  return { out, perTable: calls.filter((c) => /\/unity-catalog\/tables\/[^?]/.test(c)).length };
}

test('REQ-1170: a launch of 50 tables reads native filters from the schema listing, no workspace call per table (must-keep)', async () => {
  const { out, perTable } = await launch(path.join(LIB, 'sourceAccess.js'));
  assert.equal(perTable, 0);
  assert.deepEqual(out.policied, [TABLES[7]]);
});

test('REQ-1170: a copy of the real module that skips the listing reads one table per table (must-fail planted)', async () => {
  const src = fs.readFileSync(path.join(LIB, 'sourceAccess.js'), 'utf8');
  const planted = src.replace(/const info = await listedInfo\(req, table\);\s*if \(info\) return tableInfoIsPolicied\(info\);/, '');
  assert.notEqual(planted, src, 'the plant must change the module');
  const copy = plantCopy(path.join(LIB, 'sourceAccess.js'), planted);
  try {
    const { perTable } = await launch(copy.file);
    assert.equal(perTable, 50);
  } finally {
    copy.dispose();
  }
});
