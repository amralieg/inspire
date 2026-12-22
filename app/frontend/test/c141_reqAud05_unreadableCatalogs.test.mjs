import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { unreadableCatalogs } from '../src/lib/classifyTree.js';

test('REQ-AUD-05: a catalog the App cannot read is offered to Request Access', () => {
  const nodes = [{ fqn: 'a', unreadable: true }, { fqn: 'b', unreadable: false }];
  assert.deepEqual(unreadableCatalogs(nodes), [{ type: 'catalog', full_name: 'a' }]);
  assert.deepEqual(unreadableCatalogs([{ fqn: 'b' }]), []);
  assert.match(readFileSync(new URL('../src/components/startWizard/ClassifyTreeStep.jsx', import.meta.url), 'utf8'), /<RequestAccessBar objects=\{unreadableCatalogs\(nodes\)\}/);
});
