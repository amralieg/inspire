import test from 'node:test';
import assert from 'node:assert/strict';
import { moreItemsOf } from '../src/lib/moreMenu.js';

test('REQ-510 the More menu keeps only real, unique, visible actions so an empty More never shows', () => {
  const keep = { label: 'Export', onSelect() {} };
  const out = moreItemsOf([keep, { label: 'Export' }, { label: ' ' }, { label: 'Hidden', hidden: true }, null, { label: 'Delete', danger: true }]);
  assert.deepEqual(out.map((i) => i.label), ['Export', 'Delete']);
  assert.equal(out[0], keep);
  assert.deepEqual(moreItemsOf(undefined), []);
  assert.deepEqual(moreItemsOf([{ label: 'x', hidden: true }]), []);
});
