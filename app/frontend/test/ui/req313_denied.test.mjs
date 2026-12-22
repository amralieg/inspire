import { test } from 'node:test';
import assert from 'node:assert/strict';
import { deniedPermissions } from '../../src/lib/permissionBus.js';

test('REQ-313: a 403 with no grant list still opens the Permission Required dialog with the reason', () => {
  assert.deepEqual(deniedPermissions(403, 'No access to this table', undefined), [{ why: 'No access to this table', statements: [] }]);
  assert.deepEqual(deniedPermissions(403, 'x', []), [{ why: 'x', statements: [] }]);
});

test('REQ-313: a grant list the server sent, or a non-403 error, is left alone', () => {
  const given = [{ statements: ['GRANT SELECT ON TABLE `c`.`s`.`t` TO `u`'] }];
  assert.equal(deniedPermissions(403, 'm', given), given);
  assert.equal(deniedPermissions(500, 'm', undefined), undefined);
  assert.equal(deniedPermissions(403, '  ', undefined), undefined);
});
