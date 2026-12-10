'use strict';
// W92 (REQ-803): the follow-ups of one classify session must not re-read the whole catalog's information_schema (15 s each at 5,000 tables).
// Same scale model as c46ScaleClassify.test.js (1 ms = 0.1 s). The reads are shared through deps.cached (makeReadCache), per person.
const test = require('node:test');
const assert = require('node:assert/strict');
const { classifyScope, makeReadCache } = require('../lib/scopeClassify');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function world(schemaCount, perSchema, cached) {
  const w = { tableReads: 0 };
  const schemas = Array.from({ length: schemaCount }, (_, i) => `s${i}`);
  w.deps = {
    cached,
    query: async (sql) => {
      if (/information_schema\.catalogs/i.test(sql)) return [{ catalog_name: 'big', comment: '' }];
      if (/GROUP BY catalog_name/i.test(sql)) return [{ catalog_name: 'big', n: schemaCount * perSchema }];
      if (/GROUP BY table_catalog/i.test(sql)) return [{ table_catalog: 'big', n: schemaCount * perSchema }];
      if (/\.schemata/i.test(sql)) { await sleep(20); return schemas.map((s) => ({ catalog_name: 'big', schema_name: s, comment: '' })); }
      if (/\.tables/i.test(sql)) { w.tableReads += 1; await sleep(Math.round(schemaCount * perSchema * 0.03)); return schemas.flatMap((s) => Array.from({ length: perSchema }, (_, k) => ({ table_catalog: 'big', table_schema: s, table_name: `t${k}`, comment: '' }))); }
      return [];
    },
    ask: async (prompt) => {
      const lines = [...String(prompt).matchAll(/^(\d+)\. /gm)];
      await sleep(/TABLES:/.test(prompt) ? 20 + lines.length : 30);
      if (/CATALOGS:/.test(prompt)) return lines.map(([, n]) => `${n}|p|b`).join('\n');
      if (/TABLES:/.test(prompt)) return lines.map(([, n]) => `${n}|p|m`).join('\n');
      return lines.map(([, n]) => `${n}|b`).join('\n');
    },
    now: () => Date.now(),
  };
  return w;
}
async function session(w) {
  const { pendingTops, mergeRest } = await import('../../frontend/src/lib/classifyTree.js');
  const t0 = Date.now();
  let cur = await classifyScope(w.deps, { budgetMs: 450 });
  for (let i = 0; i < 30; i += 1) {
    const rest = pendingTops(cur);
    if (!rest.length) break;
    cur = mergeRest(cur, await classifyScope(w.deps, { budgetMs: 450, picks: rest }));
  }
  return { cur, pending: pendingTops(cur).length, sim: ((Date.now() - t0) * 100) / 1000 };
}

test('W92: the whole-catalog tables read happens once per classify session (4,980 tables)', async () => {
  const cache = makeReadCache();
  const w = world(60, 83, (sql, run) => cache('ann|wh', sql, run));
  const got = await session(w);
  console.log(`w92: table reads ${w.tableReads}, sim ${Math.round(got.sim)} s, pending ${got.pending}`);
  assert.equal(got.pending, 0);
  assert.equal(w.tableReads, 1);
  assert.equal(got.cur.catalogs[0].children.length, 60);
});

test('W92: the cache is never shared across people', async () => {
  const cache = makeReadCache();
  let runs = 0;
  await cache('ann|w', 'SELECT 1', async () => { runs += 1; });
  await cache('bob|w', 'SELECT 1', async () => { runs += 1; });
  await cache('ann|w', 'SELECT 1', async () => { runs += 1; });
  assert.equal(runs, 2);
});

test('W92: a failed read and an expired entry are read again', async () => {
  let t = 0;
  const cache = makeReadCache(1000, () => t);
  let runs = 0;
  await cache('a', 'q', async () => { runs += 1; throw new Error('x'); }).catch(() => {});
  await sleep(5);
  await cache('a', 'q', async () => { runs += 1; });
  t = 2000;
  await cache('a', 'q', async () => { runs += 1; });
  assert.equal(runs, 3);
});

test('REQ-649: schemas listed without their tables keep the catalog count, so including it brings its tables in', async () => {
  const { evaluateTree, setNode, classifyReady } = await import('../../frontend/src/lib/classifyTree.js');
  const w = world(13, 0, null); // the tables read answers no row, the counts say 295
  const query = w.deps.query;
  w.deps.query = async (sql) => (/GROUP BY table_catalog/i.test(sql) ? [{ table_catalog: 'big', n: 295 }] : query(sql));
  const got = await classifyScope(w.deps, { budgetMs: 450 });
  const cat = got.catalogs[0];
  assert.equal(cat.tables, 295);
  const { totals } = evaluateTree(got, setNode(got, {}, 'big', true));
  assert.equal(totals.in, 295);
  assert.equal(classifyReady(totals), true); // Next is enabled
});

test('REQ-649c: schemas listed but no readable table (and no count) is an unreadable catalog, counted with the unreadable ones', async () => {
  const w = world(13, 0, null); // schemas read answers 13 schemas, tables read and counts answer nothing
  const got = await classifyScope(w.deps, { budgetMs: 450 });
  const cat = got.catalogs[0];
  assert.equal(cat.in, false);
  assert.match(cat.reason, /cannot read this catalog/i);
  assert.deepEqual(got.unreadable, ['big']);
});
