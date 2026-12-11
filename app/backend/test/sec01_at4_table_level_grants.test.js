// SEC-01 AT4, corrected by REQ-408 (D-C62-13, owner ask: "instead of adding SELECT on 10 tables in 1 schema, add select on the schema"):
// a read grant is asked at schema level. permissionRequired coarsens table reads to one SELECT ON SCHEMA; exact keeps a view grant.
const test = require('node:test');
const assert = require('node:assert/strict');
const { permissionRequired } = require('../lib/permissions');

const TABLE_GRANT = 'GRANT SELECT ON TABLE `c`.`s`.`t` TO `sp`';
const SCHEMA_GRANT = 'GRANT SELECT ON SCHEMA `c`.`s` TO `sp`';

test('AT4: permissionRequired asks a table-level SELECT at the schema', () => {
  const got = permissionRequired({ statements: [TABLE_GRANT] });
  assert.deepEqual(got.statements, [SCHEMA_GRANT], `AT4: the table read must be asked at schema level: ${JSON.stringify(got.statements)}`);
});

test('AT4: two tables of one schema are one schema-level grant', () => {
  const got = permissionRequired({ statements: [TABLE_GRANT, 'GRANT SELECT ON TABLE `c`.`s`.`u` TO `sp`'] });
  assert.deepEqual(got.statements, [SCHEMA_GRANT], `AT4: two tables must be one schema line: ${JSON.stringify(got.statements)}`);
});
