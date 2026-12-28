const test = require('node:test');
const assert = require('node:assert/strict');
const { createSourceAccess } = require('../lib/sourceAccess');
const { majorityGrants } = require('../lib/grantScope');

const APP = 'app-sp-id';
const APP_TOKEN = 'app-token';
const PERSON = 'person-tok';
const ROWS = [
  { level: 'schema', privilege: 'OWNER', principal: 'owner@example.com', mine: 'true', me: 'owner@example.com' },
  { level: 'table', privilege: 'OWNER', principal: 'owner@example.com', mine: 'true', me: 'owner@example.com' },
];

function sourceAccessFor(schemaSize) {
  const listed = [];
  const executeSql = async (host, token, wh, sql) => {
    const text = String((sql && sql.sql) || sql);
    if (/LIMIT 0/.test(text) && token === APP_TOKEN) {
      const t = (/FROM\s+(\S+)/.exec(text) || [])[1].replace(/`/g, '');
      throw new Error(`[INSUFFICIENT_PERMISSIONS] User does not have SELECT on Table '${t}'.`);
    }
    if (/information_schema/.test(sql)) return { rows: ROWS };
    return { rows: [] };
  };
  const dbFetch = async (host, token, path) => {
    if (String(path).includes('/Me')) return { ok: true, status: 200, text: async () => JSON.stringify({ applicationId: APP, displayName: 'riverside-assets' }) };
    if (String(path).startsWith('/api/2.1/unity-catalog/tables?')) {
      listed.push(token);
      const tables = Array.from({ length: schemaSize }, (_, i) => ({ full_name: `main.s.t${i}` }));
      return { ok: true, status: 200, text: async () => JSON.stringify({ tables }) };
    }
    return { ok: true, status: 200, text: async () => '{}', json: async () => ({}) };
  };
  const sa = createSourceAccess({ executeSql, sqlResultToObjects: (r) => (r && r.rows) || [], dbFetch, appToken: async () => APP_TOKEN });
  return { sa, listed };
}
const REQ = () => ({ dbHost: 'h.example.com', dbToken: PERSON, dbTokenKind: 'person', headers: { 'x-forwarded-access-token': PERSON } });
const reads = (statements, level) => statements.filter((sql) => new RegExp(`^GRANT SELECT ON ${level} `).test(sql));

test('REQ-408: 3 of 4 tables of one schema ask SELECT once on the schema in the Permission Required dialog', async () => {
  const { sa, listed } = sourceAccessFor(4);
  const got = await sa.sourceAccess(REQ(), 'wh', ['main.s.t0', 'main.s.t1', 'main.s.t2'], 'discover');
  const statements = got.app_unreadable.permissions[0].statements;
  assert.deepEqual(reads(statements, 'SCHEMA'), [`GRANT SELECT ON SCHEMA \`main\`.\`s\` TO \`${APP}\``], JSON.stringify(statements));
  assert.deepEqual(reads(statements, 'TABLE'), [], JSON.stringify(statements));
  assert.ok(listed.length > 0 && listed.every((t) => t === PERSON), `the schema is counted with the person's sign-in: ${JSON.stringify(listed)}`);
});

test('REQ-408 with D-GRAIN-3A (D-C166-12): 2 of 10 tables of one schema ask SELECT once on the schema', async () => {
  const { sa } = sourceAccessFor(10);
  const got = await sa.sourceAccess(REQ(), 'wh', ['main.s.t0', 'main.s.t1'], 'discover');
  const statements = got.app_unreadable.permissions[0].statements;
  assert.equal(reads(statements, 'SCHEMA').length, 1, JSON.stringify(statements));
  assert.equal(reads(statements, 'TABLE').length, 0, JSON.stringify(statements));
});

test('REQ-408: the grain rule (D-C166-12) keeps write grants, other schemas and an unknown schema size exactly as named', () => {
  const T = (s, t, p = 'SELECT') => `GRANT ${p} ON TABLE \`c\`.\`${s}\`.\`${t}\` TO \`sp\``;
  const input = [T('a', 'x'), T('a', 'y'), T('a', 'x', 'MODIFY'), T('b', 'x'), T('b', 'y'), T('a', 'x', 'READ METADATA'), T('a', 'y', 'READ METADATA')];
  const asked = ['GRANT SELECT ON SCHEMA `c`.`a` TO `sp`', T('a', 'x', 'MODIFY'), 'GRANT SELECT ON SCHEMA `c`.`b` TO `sp`',
    'GRANT READ METADATA ON SCHEMA `c`.`a` TO `sp`'];
  assert.deepEqual(majorityGrants(input, { 'c.a': 3 }), asked);
  assert.deepEqual(majorityGrants(input, {}), asked);
  assert.deepEqual(majorityGrants([T('a', 'x')], { 'c.a': 1 }), [T('a', 'x')]);
});
