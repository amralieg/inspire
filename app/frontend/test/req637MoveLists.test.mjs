// REQ-637: Classify keeps two lists, Included and Excluded; a person moves an item either way and the move wins over the classifier.
// Runs the real tree logic behind the two lists. Must-fail (if moves were lost): a moved table lands in the other list and back.
// Must-keep: untouched tables still follow the classifier.
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateTree, setNode, exportExclusions } from '../src/lib/classifyTree.js';

const tbl = (name, inn) => ({ level: 'table', name, fqn: `main.sales.${name}`, in: inn, reason: 'r', tables: 1, children: [] });
const RESULT = { partial: false, catalogs: [
  { level: 'catalog', name: 'main', fqn: 'main', in: true, reason: 'r', tables: 3, children: [
    { level: 'schema', name: 'sales', fqn: 'main.sales', in: true, reason: 'r', tables: 3, children: [tbl('orders', true), tbl('items', true), tbl('copy', false)] },
  ] },
] };
const excluded = (o) => exportExclusions(RESULT, o).map((e) => e.node).sort();

test('REQ-637: a table moves Included to Excluded and back, by the person\'s choice', () => {
  assert.deepEqual(excluded({}), ['main.sales.copy']);
  const out = setNode(RESULT, {}, 'main.sales.orders', false);
  assert.deepEqual(excluded(out), ['main.sales.copy', 'main.sales.orders']);
  assert.deepEqual(evaluateTree(RESULT, out).totals.in, 1);
  const back = setNode(RESULT, out, 'main.sales.orders', true);
  assert.deepEqual(excluded(back), ['main.sales.copy']);
  assert.equal(Object.keys(back).length, 0, 'moving back to the classifier state leaves no override');
});

test('REQ-637: moving an Excluded table to Included keeps it, and untouched tables still follow the classifier', () => {
  const inn = setNode(RESULT, {}, 'main.sales.copy', true);
  assert.deepEqual(excluded(inn), []);
  const t = evaluateTree(RESULT, inn).totals;
  assert.equal(t.in, 3);
  assert.equal(setNode(RESULT, inn, 'main.sales.items', false)['main.sales.copy'], true, 'an earlier move survives a later one');
});
