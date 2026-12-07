'use strict';
// c46 T-803-S11: classify at 60 schemas x 83 tables (~5,000 tables, one catalog) must converge through the client's follow-up loop in a bounded
// number of calls and simulated time. Time is scaled 1 ms = 0.1 s: a model call costs 2 s + 0.1 s per table (a 300-table batch is 32 s),
// the information_schema.tables read of a non-admin person takes 15 s at 5,000 tables (3 s at 1,000), repeated by every follow-up, the request budget is 45 s. A call cut at the budget is wasted work.
const test = require('node:test');
const assert = require('node:assert/strict');
const { classifyScope } = require('../lib/scopeClassify');

const SCALE = 100;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function world(schemaCount, perSchema) {
  const w = { modelCalls: 0, tableCalls: 0 };
  const schemas = Array.from({ length: schemaCount }, (_, i) => `s${i}`);
  w.deps = {
    query: async (sql) => {
      if (/information_schema\.catalogs/i.test(sql)) { await sleep(10); return [{ catalog_name: 'big', comment: '' }]; }
      if (/GROUP BY catalog_name/i.test(sql)) return [{ catalog_name: 'big', n: schemaCount * perSchema }];
      if (/GROUP BY table_catalog/i.test(sql)) return [{ table_catalog: 'big', n: schemaCount * perSchema }];
      if (/\.schemata/i.test(sql)) { await sleep(20); return schemas.map((s) => ({ catalog_name: 'big', schema_name: s, comment: '' })); }
      if (/\.tables/i.test(sql)) { await sleep(Math.round((schemaCount * perSchema) * 0.03)); return schemas.flatMap((s) => Array.from({ length: perSchema }, (_, k) => ({ table_catalog: 'big', table_schema: s, table_name: `t${k}`, table_type: 'MANAGED', comment: '' }))); }
      return [];
    },
    ask: async (prompt) => {
      const lines = [...String(prompt).matchAll(/^(\d+)\. /gm)];
      w.modelCalls += 1;
      const isTables = /TABLES:/.test(prompt);
      if (isTables) w.tableCalls += 1;
      await sleep(isTables ? 20 + Math.round(lines.length * 1.0) : 30 + (/SCHEMAS of/.test(prompt) ? lines.length : 0));
      if (/CATALOGS:/.test(prompt)) return lines.map(([, n]) => `${n}|p|b`).join('\n');
      if (isTables) return lines.map(([, n]) => `${n}|p|m`).join('\n');
      return lines.map(([, n]) => `${n}|b`).join('\n');
    },
    now: () => Date.now(),
  };
  return w;
}

// the client loop of ClassifyTreeStep.jsx: ask again on the pending nodes until none is left or a call sorts nothing
async function clientLoop(w, maxRequests = 30) {
  const tree = await import('../../frontend/src/lib/classifyTree.js');
  const { pendingTops, mergeRest } = tree;
  const smallerBatch = tree.smallerBatch || (() => null); // the base never asks again with a smaller batch
  const t0 = Date.now();
  let cur = await classifyScope(w.deps, { budgetMs: 450 });
  let requests = 1;
  let batch = 300;
  while (requests < maxRequests) {
    const rest = pendingTops(cur);
    if (!rest.length) break;
    const next = mergeRest(cur, await classifyScope(w.deps, { budgetMs: 450, picks: rest, ...(batch < 300 ? { batch } : {}) }));
    requests += 1;
    const same = pendingTops(next).join('\n') === rest.join('\n');
    cur = next;
    if (same && smallerBatch(batch)) { batch = smallerBatch(batch); continue; } // as ClassifyTreeStep.jsx
    if (same) break;
  }
  return { cur, requests, simSeconds: ((Date.now() - t0) * SCALE) / 1000, pending: pendingTops(cur).length };
}

test('T-803-S11: 60 schemas x 83 tables (4,980) finish inside 14 requests and 12 simulated minutes', async () => {
  const w = world(60, 83);
  const got = await clientLoop(w);
  console.log(`c46 scale60: requests ${got.requests}, model calls ${w.modelCalls}, table calls ${w.tableCalls}, sim ${Math.round(got.simSeconds)} s, pending ${got.pending}`);
  assert.equal(got.pending, 0, 'every table is sorted');
  assert.ok(got.requests <= 14, `requests ${got.requests}`);
  assert.ok(got.simSeconds <= 720, `simulated ${got.simSeconds} s`);
  assert.ok(w.tableCalls <= 120, `table calls ${w.tableCalls}`);
});

test('T-803-S11: 20 schemas x 50 tables (1,000) still finish inside 3 requests', async () => {
  const w = world(20, 50);
  const got = await clientLoop(w);
  console.log(`c46 scale20: requests ${got.requests}, model calls ${w.modelCalls}, sim ${Math.round(got.simSeconds)} s, pending ${got.pending}`);
  assert.equal(got.pending, 0);
  assert.ok(got.requests <= 3, `requests ${got.requests}`);
});
