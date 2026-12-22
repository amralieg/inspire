import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/accessRequestGroups.js';

test('REQ-546 accessRequestGroups', () => {
  const { groupByParent, scrollableList } = m;
  const g = groupByParent([{ name: 'c.s.t1' }, { name: 'c.s.t2' }, { name: 'c.x.t3' }]);
  assert.equal(g.length, 2);
  assert.deepEqual(g[0].children, ['c.s.t1', 'c.s.t2']);
  assert.equal(scrollableList(g).copyable, false);
});
