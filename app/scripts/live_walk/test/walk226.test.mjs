import { test } from 'node:test';
import assert from 'node:assert/strict';
import { granteesOf, judge, pickBuildable } from '../walk226.mjs';
test('grantees are read after TO', () => assert.deepEqual(granteesOf('GRANT SELECT ON TABLE `c`.`s`.`t` TO `admins`\nGRANT USE CATALOG ON CATALOG `c` TO `abc-123`'), ['admins', 'abc-123']));
test('an admins grantee with no copy naming it fails', () => assert.ok(judge('Permission Required\nGRANT SELECT ON TABLE `c`.`s`.`t` TO `admins`', 'GRANT SELECT ON TABLE `c`.`s`.`t` TO `admins`').length));
test('an admins grantee the copy names passes', () => assert.deepEqual(judge('Permission Required\nThese commands give admins read access with each person\'s own access.\nGRANT SELECT ON TABLE `c`.`s`.`t` TO `admins`', 'GRANT SELECT ON TABLE `c`.`s`.`t` TO `admins`'), []));
test('a row already building is skipped: the first buildable use case is picked', () => {
  const rows = [{ title: 'A', canBuild: false }, { title: 'B', canBuild: true }, { title: 'C', canBuild: true }];
  assert.equal(pickBuildable(rows), 'B');
  assert.equal(pickBuildable(rows, 'C'), 'C');
  assert.equal(pickBuildable(rows, 'A'), null);
  assert.equal(pickBuildable([{ title: 'A', canBuild: false }]), null);
});
