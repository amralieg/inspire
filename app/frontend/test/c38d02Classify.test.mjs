// C38 d02_6: classify Next needs tables in, unreadable catalogs raise no unactionable warning, child schemas follow an included catalog.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { evaluateTree, setNode } from '../src/lib/classifyTree.js';
import * as tree from '../src/lib/classifyTree.js';

const tbl = (s, n, inn, reason, extra = {}) => ({ level: 'table', name: n, fqn: `${s}.${n}`, in: inn, reason, tables: 1, ...extra });
const RESULT = { catalogs: [
  { level: 'catalog', name: 'locked', fqn: 'locked', env: 'prod', kind: 'business', in: false, reason: 'You cannot read this catalog', tables: 0, children: [] },
  { level: 'catalog', name: 'off', fqn: 'off', env: 'prod', kind: 'business', in: false, reason: 'Catalog left out', tables: 2, children: [
    { level: 'schema', name: 'sales', fqn: 'off.sales', in: false, inherited: true, reason: 'Catalog left out', tables: 2, children: [
      tbl('off.sales', 'a', false, 'Catalog left out', { inherited: true }), tbl('off.sales', 'b', false, 'Catalog left out', { inherited: true })] }] },
] };
const step = () => readFileSync(new URL('../src/components/startWizard/ClassifyTreeStep.jsx', import.meta.url), 'utf8');

test('C36-W1b-04: classify Next is off with 0 included tables', () => {
  assert.equal(typeof tree.classifyReady, 'function', 'the Next rule lives in classifyTree.classifyReady');
  const zero = evaluateTree(RESULT, {});
  assert.equal(zero.totals.in, 0);
  assert.equal(tree.classifyReady(zero.totals), false);
  assert.equal(tree.classifyReady(evaluateTree(RESULT, setNode(RESULT, {}, 'off', true)).totals), true);
  assert.match(step(), /onReady\?\.\(Boolean\(result\) && !resting && classifyReady\(evaluated\.totals\)\)/);
});

test('RC7W-W1b-11: an unreadable catalog raises no "Switch a table in" warning and shows 0 tables', () => {
  const ev = evaluateTree(RESULT, {});
  assert.equal(ev.warnings.some((w) => w.fqn === 'locked'), false);
  const locked = ev.nodes.find((n) => n.fqn === 'locked');
  assert.equal(locked.tables, 0);
  assert.equal(locked.unreadable, true);
  assert.match(step(), /n\.unreadable\) && n\.level !== 'table'/, 'the 0 tables count shows on the Excluded side too');
});

test('C36-W1b-05: schemas of an included catalog never read "Catalog left out"', () => {
  const ev = evaluateTree(RESULT, setNode(RESULT, {}, 'off', true));
  const off = ev.nodes.find((n) => n.fqn === 'off');
  assert.equal(off.in, true);
  assert.equal(off.children[0].in, true);
  assert.equal(off.children[0].reason, 'Switched in by you');
  assert.notEqual(off.children[0].children[0].reason, 'Catalog left out');
});

test('C38-C05r3-02: Stop on a chosen scope over 100 tables keeps the unsorted nodes in', () => {
  const big = { catalogs: [{ level: 'catalog', name: 'c', fqn: 'c', in: true, reason: 'x', pending: true, tables: 142, children: [] }] };
  assert.equal(tree.stopPending(big).catalogs[0].in, false);
  assert.equal(tree.stopPending(big, true).catalogs[0].in, true);
});
