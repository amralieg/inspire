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
