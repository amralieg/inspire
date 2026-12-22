// REQ-638: every excluded item shows why; leaving one schema out moves only that schema and never empties the Excluded list.
// Runs the real tree logic behind the Excluded list. Must-keep: untouched siblings stay Included, earlier exclusions stay.
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateTree, setNode, exportExclusions } from '../src/lib/classifyTree.js';

const schema = (name, inn, reason, n = 2) => ({ level: 'schema', name, fqn: `main.${name}`, in: inn, reason, tables: n, children: [] });
const RESULT = { partial: false, catalogs: [
  { level: 'catalog', name: 'main', fqn: 'main', in: true, reason: 'Business catalog', tables: 6, children: [
    schema('sales', true, 'Business schema'), schema('ops', true, 'Business schema'), schema('audit', false, 'Technical schema'),
  ] },
] };

test('REQ-638: leaving one schema out moves only it; the already excluded schema stays and keeps its reason', () => {
  const o = setNode(RESULT, {}, 'main.sales', false);
  const out = exportExclusions(RESULT, o);
  assert.deepEqual(out.map((e) => e.node).sort(), ['main.audit', 'main.sales']);
  assert.ok(out.every((e) => typeof e.reason === 'string' && e.reason.trim()), 'every excluded item carries a reason');
  assert.equal(out.find((e) => e.node === 'main.audit').reason, 'Technical schema');
  const t = evaluateTree(RESULT, o).totals;
  assert.deepEqual([t.in, t.out], [2, 4], 'only the clicked schema changed side');
});

test('REQ-638: bringing the clicked schema back leaves the list as the classifier made it, never empty', () => {
  const o = setNode(RESULT, setNode(RESULT, {}, 'main.sales', false), 'main.sales', true);
  assert.deepEqual(exportExclusions(RESULT, o).map((e) => e.node), ['main.audit']);
});

// Must-fail if the sibling restore in setNode is dropped: bringing one schema back from an excluded catalog must not bring its left-out siblings back too.
const OUT_CATALOG = { partial: false, catalogs: [
  { level: 'catalog', name: 'main', fqn: 'main', in: false, reason: 'Technical catalog', tables: 4, children: [
    schema('sales', false, 'Technical schema'), { ...schema('ops', false, 'Technical schema'), inherited: true },
  ] },
] };

test('REQ-638: bringing one left-out schema back leaves the other left-out schema excluded with its reason', () => {
  const o = setNode(OUT_CATALOG, {}, 'main.sales', true);
  const tree = evaluateTree(OUT_CATALOG, o);
  const kids = tree.nodes[0].children;
  assert.equal(kids.find((k) => k.fqn === 'main.sales').in, true);
  assert.equal(kids.find((k) => k.fqn === 'main.ops').in, false, 'the sibling is still left out');
  const ex = exportExclusions(OUT_CATALOG, o);
  assert.deepEqual(ex.map((e) => e.node), ['main.ops']);
  assert.ok(typeof ex[0].reason === 'string' && ex[0].reason.trim(), 'the left-out schema still shows a reason');
});
