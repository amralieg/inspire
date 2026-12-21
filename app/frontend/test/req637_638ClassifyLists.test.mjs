// REQ-637 (Amr 2 Dec): Classify has two lists, Included and Excluded; the user moves items either way, one or many.
// REQ-638: every excluded item says why; bringing one schema back moves only it, the list never empties.
// Row-named proof (ALREADY-ON-DEV: c41be0198, 4c265a156). Pure logic of src/lib/classifyTree.js; the side-by-side layout is ui/d2ClassifyTreeStep.ui.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateTree, setNode, totalsLine, exportExclusions } from '../src/lib/classifyTree.js';

const t = (schema, name, inn, reason) => ({ level: 'table', name, fqn: `${schema}.${name}`, in: inn, reason, tables: 1, ...(inn ? {} : { inherited: true }) });
const sch = (name, inn, reason) => ({ level: 'schema', name, fqn: `c.${name}`, in: inn, reason, tables: 1, children: [t(`c.${name}`, 't', inn, reason)] });
const RESULT = { partial: false, catalogs: [{ level: 'catalog', name: 'c', fqn: 'c', kind: 'business', in: true, reason: 'Business catalog', tables: 3,
  children: [sch('sales', true, 'Business schema'), sch('audit', false, 'Technical schema'), sch('logs', false, 'Technical schema')] }] };
const flat = (e) => { const m = {}; const go = (ns) => ns.forEach((n) => { m[n.fqn] = n; go(n.children || []); }); go(e.nodes); return m; };

test('REQ-637 an item moves Included to Excluded and back, the totals follow', () => {
  assert.equal(totalsLine(evaluateTree(RESULT, {}).totals).split(',')[0], '1 in');
  let o = setNode(RESULT, {}, 'c.audit', true);
  assert.equal(flat(evaluateTree(RESULT, o))['c.audit'].in, true, 'moved to Included');
  assert.equal(totalsLine(evaluateTree(RESULT, o).totals).split(',')[0], '2 in');
  o = setNode(RESULT, o, 'c.audit', false);
  assert.equal(flat(evaluateTree(RESULT, o))['c.audit'].in, false, 'and back to Excluded');
});
test('REQ-637 many items move in one go (select all of the Excluded list)', () => {
  const out = Object.values(flat(evaluateTree(RESULT, {}))).filter((n) => n.level === 'schema' && !n.in).map((n) => n.fqn);
  const o = out.reduce((acc, f) => setNode(RESULT, acc, f, true), {});
  assert.ok(out.length === 2 && Object.values(flat(evaluateTree(RESULT, o))).filter((n) => n.level === 'schema').every((n) => n.in));
});
test('REQ-638 must-fail: every excluded item names why, and moving one schema leaves the other excluded one in place', () => {
  const before = Object.values(flat(evaluateTree(RESULT, {}))).filter((n) => !n.in);
  assert.ok(before.length >= 2);
  for (const n of before) assert.ok(typeof n.reason === 'string' && n.reason.length > 0, `${n.fqn} has a reason`);
  const after = flat(evaluateTree(RESULT, setNode(RESULT, {}, 'c.audit', true)));
  assert.equal(after['c.audit'].in, true);
  assert.equal(after['c.logs'].in, false, 'the other left-out schema stays out');
  assert.ok(after['c.logs'].reason.length > 0);
  assert.ok(exportExclusions(RESULT, setNode(RESULT, {}, 'c.audit', true)).some((e) => e.node === 'c.logs'), 'the plan still excludes it');
});
