const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');
const { coarseGrants } = require('../lib/grantScope');

// REQ-178 / REQ-408: pure grant-SQL builders, no server. The audience gets App views only; a grant needs an owner-level holder;
// read grants on every table of a schema collapse to the schema.
const VIEW = 'main.s.orders_scope';
const RAW = 'main.s.orders_raw';
const WHO = 'viewer@x';

test('REQ-178: the audience is offered grants on the App view only, never on the raw source table', () => {
  const left = [VIEW, RAW].map((table) => ({ table, owner: 'o', grants: I.scopeGrantStatements(table, WHO) }));
  const offered = I.appReadsGrantableFor(left, [WHO], [VIEW]);
  assert.ok(offered.length > 0);
  const plain = (sql) => sql.replace(/`/g, '');
  for (const sql of offered) assert.ok(plain(sql).includes(VIEW) || /ON (CATALOG|SCHEMA)/.test(sql), sql);
  assert.ok(!offered.some((sql) => plain(sql).includes(RAW)), 'no statement names the raw source table');
});

test('REQ-178: a grant is offered only for a principal that may open the App (host identity is not the audience)', () => {
  const left = [{ table: VIEW, owner: 'o', grants: I.scopeGrantStatements(VIEW, WHO) }];
  assert.deepEqual(I.appReadsGrantableFor(left, ['host-sp'], [VIEW]), []);
});

test('REQ-178: only an owner or MANAGE holder can grant; a plain reader cannot', () => {
  assert.equal(I.canGrantWith(['SELECT', 'USE SCHEMA']), false);
  assert.equal(I.canGrantWith(['MANAGE']), true);
  assert.equal(I.canGrantWith(['OWNER']), true);
});

test('REQ-178: a non-owner settings change is refused with 403 before any side effect', () => {
  const refusal = I.implementSettingsOwnerRefusal({ spec_version: 3 }, 'stranger@x');
  assert.equal(refusal && refusal.status, 403);
});

test('REQ-408: SELECT on ten tables of one schema asks as one SELECT on the schema', () => {
  const stmts = Array.from({ length: 10 }, (_, i) => `GRANT SELECT ON TABLE \`c\`.\`s\`.\`t${i}\` TO \`${WHO}\``);
  const out = coarseGrants(stmts);
  assert.equal(out.filter((s) => /SELECT ON/.test(s)).length, 1);
  assert.ok(out.some((s) => s.startsWith('GRANT SELECT ON SCHEMA `c`.`s`')));
  assert.ok(!out.some((s) => /ON TABLE/.test(s)));
});

test('REQ-408 / REQ-232: MODIFY on the settings table is never coarsened to the schema', () => {
  const stmt = 'GRANT MODIFY ON TABLE `c`.`s`.`out_assumptions` TO `app-sp`';
  assert.deepEqual(coarseGrants([stmt]), [stmt]);
});
