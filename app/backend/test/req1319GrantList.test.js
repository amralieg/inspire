const test = require('node:test');
const assert = require('node:assert/strict');
const { coarseGrants } = require('../lib/grantScope');

test('REQ-1319: a multi-privilege table grant collapses to the schema like single-privilege ones', () => {
  const out = coarseGrants(['GRANT SELECT, READ METADATA ON TABLE `c`.`s`.`t1` TO `me`', 'GRANT SELECT ON TABLE `c`.`s`.`t2` TO `me`']);
  assert.deepEqual(out.sort(), ['GRANT READ METADATA ON SCHEMA `c`.`s` TO `me`', 'GRANT SELECT ON SCHEMA `c`.`s` TO `me`']);
});

test('REQ-1319 must-keep: a write privilege list passes through exactly', () => {
  const stmt = 'GRANT MODIFY, CREATE TABLE ON SCHEMA `c`.`s` TO `me`';
  assert.deepEqual(coarseGrants([stmt]), [stmt]);
});
