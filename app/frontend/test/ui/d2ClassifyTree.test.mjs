// d2 acceptance (REQ-587 W4, T-587-UI-04): the pure tree logic. Totals "N in, M out, Overrides: K", overrides, the 0-table warning and the
// export to the plan's exclusions shape (G2). Written by the d2 planner; the d2 builder may not edit this file.
import test from 'node:test';
import assert from 'node:assert/strict';

const load = async () => {
  try { return await import('../../src/lib/classifyTree.js'); } catch (err) { assert.fail(`src/lib/classifyTree.js is missing or broken: ${err.message}`); return null; }
};

const t = (schema, name, inn, reason = 'Business table', extra = {}) => ({ level: 'table', name, fqn: `${schema}.${name}`, in: inn, reason, tables: 1, ...extra });
// main: sales (orders in, copy out, mystery unsure kept) and audit (excluded, 2 tables); empty: a business catalog whose only schema is technical.
const RESULT = {
  partial: false,
  catalogs: [
    { level: 'catalog', name: 'main', fqn: 'main', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 5, children: [
      { level: 'schema', name: 'sales', fqn: 'main.sales', kind: 'business', in: true, reason: 'Business schema', tables: 3, children: [
        t('main.sales', 'orders', true), t('main.sales', 'order_copy', false, 'Dev or test copy'), t('main.sales', 'mystery', true, 'unsure, kept', { unsure: true }),
      ] },
      { level: 'schema', name: 'audit', fqn: 'main.audit', kind: 'technical', in: false, reason: 'Technical schema', tables: 2, children: [
        t('main.audit', 'a1', false, 'Schema left out', { inherited: true }), t('main.audit', 'a2', false, 'Schema left out', { inherited: true }),
      ] },
    ] },
    { level: 'catalog', name: 'sandbox', fqn: 'sandbox', env: 'dev', kind: 'business', in: false, reason: 'Dev, test or sandbox catalog', tables: 1, children: [
      { level: 'schema', name: 'dev1', fqn: 'sandbox.dev1', in: false, reason: 'Catalog left out', inherited: true, tables: 1, children: [
        t('sandbox.dev1', 'd1', false, 'Catalog left out', { inherited: true }),
      ] },
    ] },
    { level: 'catalog', name: 'solo', fqn: 'solo', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 1, children: [
      { level: 'schema', name: 'logs', fqn: 'solo.logs', kind: 'technical', in: false, reason: 'Technical schema', tables: 1, children: [
        t('solo.logs', 'l1', false, 'Schema left out', { inherited: true }),
      ] },
    ] },
  ],
};

test('T-587-UI-04: the totals line counts tables in and out and starts at zero overrides (must-fail on the base)', async () => {
  const L = await load();
  const e = L.evaluateTree(RESULT, {});
  assert.equal(L.totalsLine(e.totals), '2 in, 5 out, 0 changed by you');
});

test('T-587-UI-04: every node has an effective in/out and a reason; an out node under an out parent says so (must-fail on the base)', async () => {
  const L = await load();
  const e = L.evaluateTree(RESULT, {});
  const all = [];
  const walk = (ns) => ns.forEach((n) => { all.push(n); walk(n.children || []); });
  walk(e.nodes);
  assert.ok(all.length >= 13);
  for (const n of all) assert.ok(typeof n.reason === 'string' && n.reason.length > 0, `${n.fqn} has a reason`);
  const mystery = all.find((n) => n.fqn === 'main.sales.mystery');
  assert.equal(mystery.in, true);
  assert.equal(mystery.reason, 'unsure, kept');
});

test('T-587-UI-04: an override updates the totals at once; including a table includes its schema and catalog; K counts the overrides (must-fail on the base)', async () => {
  const L = await load();
  let o = L.setNode(RESULT, {}, 'main.sales.orders', false);
  assert.equal(L.totalsLine(L.evaluateTree(RESULT, o).totals), '1 in, 6 out, 1 changed by you');
  o = L.setNode(RESULT, o, 'main.sales.order_copy', true);
  assert.equal(L.totalsLine(L.evaluateTree(RESULT, o).totals), '2 in, 5 out, 2 changed by you');
  o = L.setNode(RESULT, o, 'sandbox.dev1.d1', true);
  const e = L.evaluateTree(RESULT, o);
  assert.equal(L.totalsLine(e.totals), '3 in, 4 out, 5 changed by you', 'the table, its schema and its catalog are switched in');
  o = L.setNode(RESULT, o, 'main.sales.order_copy', false);
  assert.equal(L.evaluateTree(RESULT, o).totals.overrides, 4, 'putting a node back to the classifier state removes its override');
});

test('T-587-UI-04: excluding a catalog takes its tables out; including it again brings back the classified ones (must-fail on the base)', async () => {
  const L = await load();
  const o = L.setNode(RESULT, {}, 'main', false);
  assert.equal(L.totalsLine(L.evaluateTree(RESULT, o).totals), '0 in, 7 out, 1 changed by you');
  const back = L.setNode(RESULT, o, 'main', true);
  assert.equal(L.totalsLine(L.evaluateTree(RESULT, back).totals), '2 in, 5 out, 0 changed by you');
});

test('T-587-UI-04: a business catalog left with 0 tables gets a warning, a catalog with tables does not (must-fail on the base)', async () => {
  const L = await load();
  const base = L.evaluateTree(RESULT, {});
  assert.deepEqual(base.warnings.map((w) => w.fqn), ['solo'], 'solo is a business catalog with 0 tables left; the dev catalog is expected to be empty');
  assert.match(base.warnings[0].text, /solo/);
  assert.match(base.warnings[0].text, /0 tables/);
  const fixed = L.evaluateTree(RESULT, L.setNode(RESULT, {}, 'solo.logs.l1', true));
  assert.deepEqual(fixed.warnings, []);
  const emptied = L.evaluateTree(RESULT, L.setNode(RESULT, {}, 'main', false));
  assert.ok(emptied.warnings.some((w) => w.fqn === 'main'), 'a user excluding a business catalog sees the warning too');
});

test('T-587-UI-04: the export is the G2 exclusions shape, topmost excluded nodes only, user exclusions flagged (must-fail on the base)', async () => {
  const L = await load();
  const out = L.exportExclusions(RESULT, L.setNode(RESULT, {}, 'main.sales.orders', false));
  const key = (e) => e.node;
  assert.deepEqual(out.map(key).sort(), ['main.audit', 'main.sales.order_copy', 'main.sales.orders', 'sandbox', 'solo.logs']);
  for (const e of out) {
    assert.deepEqual(Object.keys(e).filter((k) => !['node', 'level', 'reason', 'overridden_by_user'].includes(k)), [], 'only G2 keys');
    assert.ok(e.reason.length > 0);
    assert.ok(['catalog', 'schema', 'table'].includes(e.level));
  }
  assert.equal(out.find((e) => e.node === 'main.sales.orders').overridden_by_user, true);
  assert.ok(!out.find((e) => e.node === 'sandbox').overridden_by_user);
  assert.equal(out.find((e) => e.node === 'sandbox').level, 'catalog');
  const included = L.exportExclusions(RESULT, L.setNode(RESULT, {}, 'main.sales.order_copy', true));
  assert.ok(!included.some((e) => e.node === 'main.sales.order_copy'), 'a node the user switched in is not an exclusion');
});

// REQ-638 (c27 sw1a): moving one node moves only that node. Bringing a schema or table back In includes its parents, but a sibling that was
// out before the move stays out (before: an inherited sibling followed the parent back In, so "I click on one schema and all disappear").
const TWO = { partial: false, catalogs: [
  { level: 'catalog', name: 'c', fqn: 'c', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 3, children: [
    { level: 'schema', name: 's1', fqn: 'c.s1', kind: 'business', in: true, reason: 'Business schema', tables: 2, children: [t('c.s1', 't1', true), t('c.s1', 't2', true)] },
    { level: 'schema', name: 's2', fqn: 'c.s2', kind: 'business', in: true, reason: 'Business schema', tables: 1, children: [t('c.s2', 't3', true)] },
  ] },
] };
test('REQ-638: bringing one schema or one table back In moves only it; its out siblings stay out with a reason (fails on f5a780647)', async () => {
  const L = await load();
  const flat = (e) => { const m = {}; const go = (ns) => ns.forEach((n) => { m[n.fqn] = n; go(n.children); }); go(e.nodes); return m; };
  let o = L.setNode(TWO, {}, 'c', false);
  o = L.setNode(TWO, o, 'c.s1', true);
  const n = flat(L.evaluateTree(TWO, o));
  assert.equal(n['c.s1'].in, true, 'the schema moved In');
  assert.equal(n['c.s1.t1'].in, true, 'its tables come with it');
  assert.equal(n['c.s2'].in, false, 'the sibling schema that was out with its catalog stays out');
  assert.equal(n['c.s2.t3'].in, false);
  assert.ok(n['c.s2'].reason.length > 0, 'the sibling still says why it is out');
  assert.ok(L.exportExclusions(TWO, o).some((e) => e.node === 'c.s2'), 'the plan still excludes the sibling');
  const one = flat(L.evaluateTree(RESULT, L.setNode(RESULT, {}, 'main.audit.a1', true)));
  assert.equal(one['main.audit.a1'].in, true, 'the table moved In');
  assert.equal(one['main.audit.a2'].in, false, 'the other table of the left-out schema stays out');
});

// c29 RC11K5-K00-01: a partial answer is finished by follow-up calls on its pending nodes; the answers replace them by fqn.
test('c29: pendingTops lists the topmost pending nodes and mergeRest swaps them for the follow-up answer, keeping the rest and clearing partial', async () => {
  const L = await load();
  const p = (n) => ({ ...n, pending: true, reason: 'Not classified yet (time budget), kept', in: true });
  const result = { partial: true, partial_note: 'Stopped', catalogs: [
    { level: 'catalog', name: 'a', fqn: 'a', in: true, reason: 'Production business catalog', tables: 3, children: [
      { level: 'schema', name: 's', fqn: 'a.s', in: true, reason: 'Business schema', tables: 3, children: [
        { level: 'table', name: 't1', fqn: 'a.s.t1', in: false, reason: 'Technical table', tables: 1, children: [] },
        p({ level: 'table', name: 't2', fqn: 'a.s.t2', tables: 1, children: [] }), p({ level: 'table', name: 't3', fqn: 'a.s.t3', tables: 1, children: [] })] }] },
    p({ level: 'catalog', name: 'b', fqn: 'b', tables: 1, children: [p({ level: 'schema', name: 'x', fqn: 'b.x', tables: 1, children: [] })] }),
  ] };
  assert.deepEqual(L.pendingTops(result), ['a.s.t2', 'a.s.t3', 'b']);
  const rest = { partial: true, partial_note: 'Stopped again', catalogs: [{ level: 'catalog', name: 'a', fqn: 'a', in: true, reason: 'x', tables: 2, children: [{ level: 'schema', name: 's', fqn: 'a.s', in: true, reason: 'x', tables: 2, children: [
    { level: 'table', name: 't2', fqn: 'a.s.t2', in: false, reason: 'Technical table', tables: 1, children: [] }, p({ level: 'table', name: 't3', fqn: 'a.s.t3', tables: 1, children: [] })] }] },
  { level: 'catalog', name: 'b', fqn: 'b', in: true, reason: 'Production business catalog', tables: 1, children: [] }] };
  const merged = L.mergeRest(result, rest);
  assert.deepEqual(L.pendingTops(merged), ['a.s.t3']);
  assert.equal(merged.partial, true);
  assert.equal(merged.partial_note, 'Stopped again');
  assert.equal(merged.catalogs[0].children[0].children[0].reason, 'Technical table', 'a node already classified is untouched');
  assert.equal(merged.catalogs[0].children[0].children[1].in, false, 'the pending table took the follow-up answer');
  const done = L.mergeRest(merged, { catalogs: [{ level: 'catalog', name: 'a', fqn: 'a', children: [{ level: 'schema', fqn: 'a.s', children: [{ level: 'table', name: 't3', fqn: 'a.s.t3', in: true, reason: 'Business table (master)', tables: 1, children: [] }] }] }] });
  assert.equal(done.partial, false);
  assert.equal('partial_note' in done, false);
});
