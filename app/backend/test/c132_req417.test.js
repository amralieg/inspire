// REQ-417: Discover must ask for every privilege the App's source check needs, READ METADATA included (ABAC policy read, HTTP 403 without it).
const test = require('node:test');
const assert = require('node:assert/strict');
const { coarseGrants } = require('../lib/grantScope.js');

test('REQ-417 must-keep: READ METADATA on tables is still named, once per schema, next to SELECT', () => {
  const got = coarseGrants(['GRANT READ METADATA ON TABLE `c`.`s`.`t1` TO `sp`', 'GRANT READ METADATA ON TABLE `c`.`s`.`t2` TO `sp`', 'GRANT SELECT ON TABLE `c`.`s`.`t1` TO `sp`']);
  assert.deepEqual(got, ['GRANT READ METADATA ON SCHEMA `c`.`s` TO `sp`', 'GRANT SELECT ON SCHEMA `c`.`s` TO `sp`']);
});

test('REQ-417 must-fail case: a READ METADATA grant is never dropped (the dialog would then name SELECT only and Discover would 403)', () => {
  const got = coarseGrants(['GRANT READ METADATA ON TABLE `c`.`s`.`t1` TO `sp`']);
  assert.ok(got.some((s) => /READ METADATA/.test(s)), `READ METADATA was dropped: ${JSON.stringify(got)}`);
  assert.ok(!got.some((s) => /MODIFY/.test(s)));
});
