import test from 'node:test';
import assert from 'node:assert/strict';
import { raisePermissions, subscribePermissions } from '../../src/lib/permissionBus.js';

const grant = (optional) => ({ statements: ['GRANT CREATE ON DATABASE databricks_postgres TO `builder`'], principal: 'builder', optional });

test('REQ-216: a grant list of only optional entries never opens a dialog on its own, so a rebuild is not blocked', () => {
  const opened = [];
  const off = subscribePermissions((permissions) => opened.push(permissions));
  raisePermissions([grant(true)]);
  assert.equal(opened.length, 0);
  off();
});

test('REQ-216: the person asking to see an optional grant, and a list with a required entry, still open the dialog (must-keep)', () => {
  const opened = [];
  const off = subscribePermissions((permissions) => opened.push(permissions));
  raisePermissions([grant(true)], {}, { explicit: true });
  raisePermissions([{ ...grant(false), statements: ['GRANT USE CATALOG ON CATALOG `c` TO `builder`'] }, grant(true)]);
  assert.equal(opened.length, 2);
  off();
});
