const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');

const TABLE = 'c.s.t';
const rows = [
  { level: 'catalog', privilege: 'USE CATALOG', principal: 'account users' },
  { level: 'schema', privilege: 'USE SCHEMA', principal: 'account users' },
  { level: 'table', privilege: 'SELECT', principal: 'account users' },
  { level: 'table', privilege: 'OWNER', principal: 'owner@x' },
  { level: 'catalog', privilege: 'OWNER', principal: 'owner@x' },
  { level: 'schema', privilege: 'OWNER', principal: 'owner@x' },
];
const privileges = (gaps) => gaps.map((g) => g.privilege).sort();
const sourcePrivileges = I.IMPLEMENT_SOURCE_NEEDS.map(([p]) => p);

test('D-1925 the Check derives the App read gaps with READ METADATA', () => {
  const check = I.outputAccess(rows, TABLE, {});
  assert.equal(check.app.ok, false);
  assert.match(JSON.stringify(check.app), /READ METADATA/);
});

test('D-1925 the build derives the same gaps as the card', () => {
  const card = I.accessPlan(TABLE, rows, 'sp-id', { needs: I.IMPLEMENT_SOURCE_NEEDS });
  const build = I.newAppReadsGaps([TABLE], [I.accessPlan(TABLE, rows)]);
  assert.deepEqual(privileges(build[0].gaps), privileges(card.gaps));
  assert.deepEqual(privileges(build[0].gaps), ['READ METADATA']);
});

test('D-1925 mode changes only the principal: live App id and audience get the same derivation', () => {
  const live = I.accessPlan(TABLE, rows, 'sp-id');
  const audience = I.accessPlan(TABLE, rows, 'reader@x');
  assert.deepEqual(privileges(live.gaps), privileges(audience.gaps));
  assert.equal(I.shareWarnings(TABLE, rows, ['reader@x']).length, 1);
  assert.equal(I.shareWarnings(TABLE, [...rows, { level: 'schema', privilege: 'READ METADATA', principal: 'account users' }], ['reader@x']).length, 0);
});

test('D-1925 the Grant and App Details statements cover every source need', () => {
  const stmts = I.scopeGrantStatements(TABLE, 'builder-id');
  assert.deepEqual(stmts.map((s) => s.match(/^GRANT (.+) ON/)[1]), sourcePrivileges);
  const granted = I.accessPlan(TABLE, null, 'builder-id').grants.map((g) => I.grantSql(g, 'builder-id'));
  assert.deepEqual(granted, stmts);
});

test('D-1925 a fully granted table has no gaps in any mode', () => {
  const full = [...rows, { level: 'table', privilege: 'READ METADATA', principal: 'account users' }];
  assert.deepEqual(I.accessPlan(TABLE, full, 'sp-id').gaps, []);
  assert.equal(I.outputAccess(full, TABLE, {}).app.ok, true);
});
