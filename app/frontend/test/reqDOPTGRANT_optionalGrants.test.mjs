import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/optionalGrants.js';

test('D-OPTGRANT optionalGrants', () => {
  const { blocksBuild, grantRows } = m;
  const gs = [{ name: 'a', optional: true }, { name: 'b', granted: true }];
  assert.equal(grantRows(gs)[0].label, 'a (optional)');
  assert.equal(grantRows(gs)[0].copy, true);
  assert.equal(blocksBuild(gs), false);
  assert.equal(blocksBuild([{ name: 'c' }]), true);
});
