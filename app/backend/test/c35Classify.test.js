'use strict';
// c35 (REQ-786, REQ-787): over 100 tables every unsure node is left out; no node is ever labelled "time budget".
const test = require('node:test');
const assert = require('node:assert/strict');
const { classifyScope } = require('../lib/scopeClassify');

const walk = (nodes, fn) => nodes.forEach((n) => { fn(n); walk(n.children || [], fn); });
const world = (count, { clockStep = 0 } = {}) => {
  const names = Array.from({ length: count }, (_, i) => `t${i}`);
  let t = 0;
  return {
    query: async (sql) => {
      if (/GROUP BY table_catalog/i.test(sql)) return [{ table_catalog: 'main', n: count }];
      if (/GROUP BY catalog_name/i.test(sql)) return [{ catalog_name: 'main', n: 1 }];
      if (/information_schema\.catalogs/i.test(sql)) return [{ catalog_name: 'main', comment: '' }];
      if (/\.schemata/i.test(sql)) return [{ catalog_name: 'main', schema_name: 'a', comment: '' }];
      if (/\.tables/i.test(sql)) return names.map((n) => ({ table_catalog: 'main', table_schema: 'a', table_name: n, table_type: 'MANAGED', comment: '' }));
      return [];
    },
    // the model answers a business table for the even ones and says nothing about the odd ones: those are unsure
    ask: async (prompt) => {
      t += clockStep;
      const lines = [...String(prompt).matchAll(/^(\d+)\. (?:\S+\.)*([A-Za-z0-9_]+)/gm)];
      if (/CATALOGS:/.test(prompt)) return lines.map(([, n]) => `${n}|p|b`).join('\n');
      if (/TABLES:/.test(prompt)) return lines.filter(([, , name]) => Number(name.slice(1)) % 2 === 0).map(([, n]) => `${n}|p|m`).join('\n');
      return lines.map(([, n]) => `${n}|b`).join('\n');
    },
    now: () => t,
  };
};
const tablesOf = (out) => { const l = []; walk(out.catalogs, (n) => { if (n.level === 'table') l.push(n); }); return l; };

test('C38-C05r3-02: tables the person chose (Let me choose) stay in even over 100 tables when unsure', async () => {
  const out = await classifyScope(world(101), { chosen: true });
  const unsure = tablesOf(out).filter((t) => t.unsure);
  assert.equal(unsure.length, 50);
  for (const t of unsure) { assert.equal(t.in, true); assert.equal(t.reason, 'unsure, kept'); }
});

test('REQ-786: with more than 100 tables an unsure table is Excluded, "unsure, left out (over 100 tables)"', async () => {
  const out = await classifyScope(world(101), {});
  const unsure = tablesOf(out).filter((t) => t.unsure);
  assert.equal(unsure.length, 50);
  for (const t of unsure) { assert.equal(t.in, false); assert.equal(t.reason, 'unsure, left out (over 100 tables)'); }
  assert.ok(tablesOf(out).filter((t) => !t.unsure).every((t) => t.in), 'sure tables stay in');
});

test('REQ-786: with 100 tables or fewer an unsure table is kept, "unsure, kept"', async () => {
  const out = await classifyScope(world(100), {});
  const unsure = tablesOf(out).filter((t) => t.unsure);
  assert.equal(unsure.length, 50);
  for (const t of unsure) { assert.equal(t.in, true); assert.equal(t.reason, 'unsure, kept'); }
});

test('REQ-787: no node is labelled "time budget", the note does not say it, and the cap is not called a budget in the source', async () => {
  const out = await classifyScope(world(10, { clockStep: 60000 }), { budgetMs: 90000 });
  assert.equal(out.partial, true);
  const all = [];
  walk(out.catalogs, (n) => all.push(n));
  assert.ok(all.some((n) => n.pending));
  for (const n of all) assert.doesNotMatch(n.reason, /budget/i);
  assert.doesNotMatch(out.partial_note || '', /budget/i);
  assert.ok(all.filter((n) => n.pending).every((n) => n.reason === 'Sorting…'));
  const src = require('node:fs').readFileSync(require.resolve('../lib/scopeClassify'), 'utf8');
  assert.doesNotMatch(src, /time budget/i);
});

// c36 (REQ-785, REQ-793): a whole UC; catalog reads past the read share are late. Every late catalog comes back pending, whatever L1 said.
const wide = (n) => {
  let t = 0;
  const cats = Array.from({ length: n }, (_, i) => `c${i}`);
  return {
    query: async (sql) => {
      if (/GROUP BY table_catalog/i.test(sql)) return cats.map((c) => ({ table_catalog: c, n: 3 }));
      if (/GROUP BY catalog_name/i.test(sql)) return cats.map((c) => ({ catalog_name: c, n: 1 }));
      if (/information_schema\.catalogs/i.test(sql)) return cats.map((c) => ({ catalog_name: c, comment: '' }));
      if (/\.schemata/i.test(sql)) { t = Math.min(900, t + 10); return [{ catalog_name: 'x', schema_name: 'a', comment: '' }]; }
      if (/\.tables/i.test(sql)) return ['x', 'y', 'z'].map((n) => ({ table_catalog: 'c', table_schema: 'a', table_name: n, table_type: 'MANAGED', comment: '' }));
      return [];
    },
    // L1: even catalogs business, odd ones technical, every third one no answer (unsure)
    ask: async (prompt) => {
      const lines = [...String(prompt).matchAll(/^(\d+)\. (?:\S+\.)*([A-Za-z0-9_]+)/gm)];
      if (/CATALOGS:/.test(prompt)) return lines.filter(([, , name]) => Number(name.slice(1)) % 3 !== 0).map(([, k, name]) => `${k}|p|${Number(name.slice(1)) % 2 ? 't' : 'b'}`).join('\n');
      if (/TABLES:/.test(prompt)) return lines.map(([, k]) => `${k}|p|m`).join('\n');
      return lines.map(([, k]) => `${k}|b`).join('\n');
    },
    now: () => t,
  };
};
const pendingCats = (out) => out.catalogs.filter((c) => c.pending).map((c) => c.name);

test('c36: every catalog whose read was late is pending, whatever L1 said, and the note counts only those', async () => {
  const out = await classifyScope(wide(286), { budgetMs: 1000 });
  const pend = pendingCats(out);
  assert.ok(pend.length > 0, `late catalogs expected, got ${pend.length}`);
  const unread = out.catalogs.filter((c) => !c.children.some((s) => s.children.length)).map((c) => c.name);
  assert.deepEqual(unread.sort(), pend.slice().sort(), 'a catalog without its tables is pending, one with them is not');
  assert.ok(pend.every((n) => out.catalogs.find((c) => c.name === n).reason === 'Sorting…'));
  assert.match(out.partial_note, new RegExp(`${pend.length} catalog reads are still to do`));
});

test('c36: a follow-up with the late catalogs as picks reads them and leaves fewer pending', async () => {
  const first = await classifyScope(wide(286), { budgetMs: 1000 });
  const picks = pendingCats(first);
  const more = await classifyScope(wide(286), { budgetMs: 1000, picks });
  const left = pendingCats(more).filter((n) => picks.includes(n));
  assert.ok(left.length < picks.length, 'progress');
  assert.ok(more.catalogs.some((c) => picks.includes(c.name) && !c.pending && c.children.length), 'children appear');
  const done = await classifyScope(wide(286), { budgetMs: 1000000, picks: picks.slice(0, 20) });
  assert.ok(done.catalogs.filter((c) => picks.slice(0, 20).includes(c.name)).every((c) => !c.pending && c.children.length));
});

// REQ-1113: the person chose two tables (Let me choose); the model calls the catalog, schema and tables technical. User input wins: the picks and the parents above them stay in.
const technicalWorld = () => ({
  query: async (sql) => {
    if (/GROUP BY table_catalog/i.test(sql)) return [{ table_catalog: 'src', n: 3 }];
    if (/GROUP BY catalog_name/i.test(sql)) return [{ catalog_name: 'src', n: 1 }];
    if (/information_schema\.catalogs/i.test(sql)) return [{ catalog_name: 'src', comment: '' }];
    if (/\.schemata/i.test(sql)) return [{ catalog_name: 'src', schema_name: 's1', comment: '' }];
    if (/\.tables/i.test(sql)) return ['a', 'b', 'c'].map((n) => ({ table_catalog: 'src', table_schema: 's1', table_name: n, table_type: 'MANAGED', comment: '' }));
    return [];
  },
  ask: async (prompt) => {
    const lines = [...String(prompt).matchAll(/^(\d+)\. /gm)];
    if (/CATALOGS:/.test(prompt)) return lines.map(([, n]) => `${n}|d|t`).join('\n');
    if (/TABLES:/.test(prompt)) return lines.map(([, n]) => `${n}|d|x`).join('\n');
    return lines.map(([, n]) => `${n}|t`).join('\n');
  },
  now: () => 0,
});

test('REQ-1113: tables the person picked stay in, with the schema and catalog above them, whatever the model calls them', async () => {
  const out = await classifyScope(technicalWorld(), { chosen: true, picks: ['src.s1.a', 'src.s1.b'] });
  const all = [];
  walk(out.catalogs, (n) => all.push(n));
  assert.deepEqual(all.map((n) => `${n.fqn}:${n.in}`), ['src:true', 'src.s1:true', 'src.s1.a:true', 'src.s1.b:true']);
  assert.ok(all.every((n) => n.reason === 'Picked by you'));
});

test('REQ-1113: without a choice the model still leaves technical nodes out', async () => {
  const out = await classifyScope(technicalWorld(), {});
  assert.equal(out.catalogs[0].in, false);
});
