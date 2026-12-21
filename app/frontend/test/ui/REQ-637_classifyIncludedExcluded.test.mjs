// REQ-637: Classify keeps two sets, Included and Excluded; the person moves items from one to the other (one or many) and the totals follow.
// Runs the real tree logic (src/lib/classifyTree.js) with no browser.
import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateTree, setNode, totalsLine, classifyReady } from '../../src/lib/classifyTree.js';

const tbl = (s, n, inn, reason = 'Business table') => ({ level: 'table', name: n, fqn: `${s}.${n}`, in: inn, reason, tables: 1 });
const RESULT = { partial: false, catalogs: [
  { level: 'catalog', name: 'main', fqn: 'main', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 5, children: [
    { level: 'schema', name: 'sales', fqn: 'main.sales', kind: 'business', in: true, reason: 'Business schema', tables: 3, children: [tbl('main.sales', 'orders', true), tbl('main.sales', 'copy', false, 'Dev or test copy'), tbl('main.sales', 'refunds', true)] },
    { level: 'schema', name: 'audit', fqn: 'main.audit', kind: 'technical', in: false, reason: 'Technical schema', tables: 2, children: [tbl('main.audit', 'a1', false, 'Schema left out'), tbl('main.audit', 'a2', false, 'Schema left out')].map((t) => ({ ...t, inherited: true })) },
  ] },
] };
const flat = (nodes) => nodes.flatMap((n) => [n, ...flat(n.children)]);
const sets = (ov) => {
  const all = flat(evaluateTree(RESULT, ov).nodes).filter((n) => n.level === 'table');
  return { inn: all.filter((n) => n.in).map((n) => n.fqn).sort(), out: all.filter((n) => !n.in).map((n) => n.fqn).sort() };
};

test('REQ-637: the classifier answer splits into an Included set and an Excluded set that together hold every table once', () => {
  const { inn, out } = sets({});
  assert.deepEqual(inn, ['main.sales.orders', 'main.sales.refunds']);
  assert.deepEqual(out, ['main.audit.a1', 'main.audit.a2', 'main.sales.copy']);
  assert.equal(totalsLine(evaluateTree(RESULT, {}).totals), '2 in, 3 out, 0 changed by you');
});

test('REQ-637: an item moves Included to Excluded and back; many items move one after the other and the totals follow', () => {
  let ov = setNode(RESULT, {}, 'main.sales.orders', false);
  assert.ok(sets(ov).out.includes('main.sales.orders'));
  assert.equal(classifyReady(evaluateTree(RESULT, ov).totals), false, 'one table left in is below the two-table minimum');
  ov = setNode(RESULT, ov, 'main.sales.orders', true);
  assert.deepEqual(sets(ov).inn, ['main.sales.orders', 'main.sales.refunds'], 'moving it back restores the set');
  ov = ['main.audit.a1', 'main.sales.copy'].reduce((o, f) => setNode(RESULT, o, f, true), ov);
  assert.deepEqual(sets(ov).inn, ['main.audit.a1', 'main.sales.copy', 'main.sales.orders', 'main.sales.refunds']);
  assert.equal(totalsLine(evaluateTree(RESULT, ov).totals).startsWith('4 in, 1 out'), true);
});

test('REQ-637 must-keep: select all and deselect all (every table moved to one side) end with every table on that side', () => {
  const tables = flat(evaluateTree(RESULT, {}).nodes).filter((n) => n.level === 'table').map((n) => n.fqn);
  const allIn = tables.reduce((o, f) => setNode(RESULT, o, f, true), {});
  assert.equal(sets(allIn).out.length, 0);
  const allOut = tables.reduce((o, f) => setNode(RESULT, o, f, false), {});
  assert.equal(sets(allOut).inn.length, 0);
});
