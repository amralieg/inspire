import test from 'node:test'; import assert from 'node:assert/strict';
import { treeNodes } from '../walktables.mjs';
test('tables of two schemas of one catalog give one catalog and both schemas', () => {
  const n = treeNodes(['c.b4_sales.pre_order', 'c.b4_sales.price_list', 'c.b4_customer.profile']);
  assert.deepEqual(n.cats, ['c']);
  assert.deepEqual(n.schemas, [{ cat: 'c', sch: 'b4_sales' }, { cat: 'c', sch: 'b4_customer' }]);
});
test('two catalogs keep first-seen order, no duplicates', () => {
  const n = treeNodes(['a.s.t1', 'b.s.t2', 'a.s.t3']);
  assert.deepEqual(n.cats, ['a', 'b']); assert.equal(n.schemas.length, 2);
});
test('an empty or malformed list gives no nodes', () => { assert.deepEqual(treeNodes([]), { cats: [], schemas: [] }); assert.deepEqual(treeNodes(['x']).cats, []); });
