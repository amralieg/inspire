const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');

// REQ-178: pure grant-SQL builders, no server. The audience gets App views only; a grant needs an owner-level holder.
// REQ-408 schema coarsening is not pinned: REQ-518 (SEC-01 W3) keeps read grants table-level and grantScope.coarseGrants is unused (C49-DEAD-01).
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
