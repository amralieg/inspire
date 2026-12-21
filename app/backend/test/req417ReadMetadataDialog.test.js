// REQ-417 (High): Discover stopped at Permission Required although the App held USE CATALOG, USE SCHEMA, SELECT and BROWSE, because the App's ABAC
// policy read needs READ METADATA and the dialog never asked for it. The source check now lists READ METADATA and BROWSE no longer counts as enough.
const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');

const SP = 'sp-app-id';
const ROW = (level, privilege, principal = SP) => ({ level, privilege, principal, mine: 'false', me: 'owner@example.com' });
const READS = [ROW('catalog', 'USE CATALOG'), ROW('schema', 'USE SCHEMA'), ROW('catalog', 'SELECT')];
const missing = (rows) => {
  const plan = I.accessPlan('main.s.orders', rows, SP, { needs: I.IMPLEMENT_SOURCE_NEEDS });
  return [...plan.grants, ...plan.gaps].map((g) => g.privilege);
};

test('REQ-417: the source check needs READ METADATA besides the read grants', () => {
  assert.ok(I.IMPLEMENT_SOURCE_NEEDS.some(([p]) => p === 'READ METADATA'));
  assert.ok(I.IMPLEMENT_ABAC_READ_NEEDS.some(([p]) => p === 'READ METADATA'));
});

test('REQ-417: an App with USE CATALOG, USE SCHEMA, SELECT and BROWSE still lacks READ METADATA (the dialog asks for it); holding it clears the gap', () => {
  assert.deepEqual(missing([...READS, ROW('catalog', 'BROWSE')]), ['READ METADATA']);
  assert.deepEqual(missing([...READS, ROW('catalog', 'BROWSE'), ROW('catalog', 'READ METADATA')]), []);
});
