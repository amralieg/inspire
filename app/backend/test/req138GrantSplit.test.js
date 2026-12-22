const test = require('node:test');
const assert = require('node:assert/strict');
const { coarseGrants } = require('../lib/grantScope');

test('a multi-privilege read grant on a table collapses to one line per schema privilege', () => {
  const out = coarseGrants(['GRANT SELECT, READ METADATA ON TABLE `c`.`s`.`t1` TO `sp`', 'GRANT SELECT ON TABLE `c`.`s`.`t2` TO `sp`']);
  assert.deepEqual(out.sort(), ['GRANT READ METADATA ON SCHEMA `c`.`s` TO `sp`', 'GRANT SELECT ON SCHEMA `c`.`s` TO `sp`']);
});

test('a multi-privilege write grant is split but never coarsened', () => {
  const out = coarseGrants(['GRANT MODIFY, CREATE TABLE ON SCHEMA `c`.`s` TO `sp`']);
  assert.deepEqual(out, ['GRANT MODIFY ON SCHEMA `c`.`s` TO `sp`', 'GRANT CREATE TABLE ON SCHEMA `c`.`s` TO `sp`']);
});
