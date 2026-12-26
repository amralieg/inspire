import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/copyTarget.js';

test('123 copyTarget', () => {
  const { copyAction } = m;
  assert.equal(copyAction({ copyExists: true, schemaExists: true }), 'reuse-existing');
  assert.equal(copyAction({ schemaExists: false, canCreateSchema: true }), 'create-schema-then-copy');
  assert.equal(copyAction({ schemaExists: false, canCreateSchema: false }), 'plain-message');
  assert.equal(copyAction({ copyExists: false, schemaExists: true }), 'copy');
});
