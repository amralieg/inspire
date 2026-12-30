// REQ-417 (High): Discover stopped at Permission Required when the App held USE CATALOG, USE SCHEMA, SELECT and BROWSE but not READ METADATA
// (the ABAC policy read returns HTTP 403), and the dialog never asked for it. Row-named proof on the real access plan and dialog statements.
const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement.js');
const { appReadStatements } = require('../lib/permissions.js');

const SP = 'sp-app';
const TABLE = 'main.s.orders';
const ROW = (level, privilege) => ({ level, privilege, principal: SP, mine: 'false', me: 'person@example.com' });
// Everything the old dialog treated as enough: BROWSE plus the three read privileges.
const HELD = [ROW('catalog', 'USE CATALOG'), ROW('catalog', 'BROWSE'), ROW('schema', 'USE SCHEMA'), ROW('table', 'SELECT'), { level: 'table', privilege: 'OWNER', principal: 'data-eng', mine: 'false', me: 'person@example.com' }];
const missing = (needs, rows = HELD) => { const p = I.accessPlan(TABLE, rows, SP, { needs }); return [...p.grants, ...p.gaps].map((g) => g.privilege); };

test('REQ-417 must-fail (old needs): the read-only needs list sees nothing missing, so the dialog never asks for READ METADATA', () => {
  assert.deepEqual(missing(I.IMPLEMENT_READ_NEEDS), []);
});

test('REQ-417 fixed: with BROWSE, USE CATALOG, USE SCHEMA and SELECT held, the source check still lacks READ METADATA and names only it', () => {
  assert.deepEqual(missing(I.IMPLEMENT_SOURCE_NEEDS), ['READ METADATA']);
});

test('REQ-417 must-keep: once READ METADATA is held nothing is asked again', () => {
  assert.deepEqual(missing(I.IMPLEMENT_SOURCE_NEEDS, [...HELD, ROW('table', 'READ METADATA')]), []);
});

test('REQ-417 dialog statements list every privilege the App source check needs, READ METADATA included', () => {
  const sql = appReadStatements(TABLE, SP);
  for (const p of ['USE CATALOG', 'USE SCHEMA', 'SELECT', 'READ METADATA']) assert.ok(sql.some((s) => s.startsWith(`GRANT ${p} `)), `${p} missing: ${sql}`);
});
