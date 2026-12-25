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

test('REQ-638: clicking one schema in an excluded catalog moves only that schema, the others stay in Excluded', () => {
  const R = { partial: false, catalogs: [
    { level: 'catalog', name: 'main', fqn: 'main', in: false, reason: 'Technical catalog', tables: 6, children: [
      ...['sales', 'ops', 'audit'].map((n) => ({ ...schema(n, false, 'Parent left out'), inherited: true })),
    ] },
  ] };
  const o = setNode(R, {}, 'main.sales', true);
  const left = exportExclusions(R, o).map((e) => e.node).sort();
  assert.deepEqual(left, ['main.audit', 'main.ops'], 'ops and audit did not follow the clicked schema In');
  assert.equal(evaluateTree(R, o).totals.in, 2);
});
