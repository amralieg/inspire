import test from 'node:test';
import assert from 'node:assert/strict';
import { raisePermissions, subscribePermissions } from '../src/lib/permissionBus.js';

const optionalLakebase = (id) => [{ id, statements: [], principal: 'app-sp', securable: 'lakebase', privilege: 'CAN_USE', optional: true, why: 'a faster Build page' }];

test('the optional Lakebase grant opens the dialog once per Build page open, not on every open (REQ-239)', () => {
  const calls = [];
  const off = subscribePermissions((permissions, extra, opts = {}) => calls.push({ quiet: Boolean(opts.quiet), optional: permissions[0].optional }));
  raisePermissions(optionalLakebase('lakebase-n01-u02'));
  raisePermissions(optionalLakebase('lakebase-n01-u02'));
  raisePermissions(optionalLakebase('lakebase-n01-u02'));
  off();
  assert.deepEqual(calls, [{ quiet: false, optional: true }, { quiet: true, optional: true }, { quiet: true, optional: true }]);
});
