'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const lib = path.resolve(__dirname, '../lib');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const SCHEMAS = 60;
const PER = 83;

function world() {
  const w = { live: 0, peak: 0, tableCalls: 0 };
  const schemas = Array.from({ length: SCHEMAS }, (_, i) => `s${i}`);
  const schemaRows = schemas.map((s) => ({ catalog_name: 'big', schema_name: s, comment: '' }));
  const tableRows = schemas.flatMap((s) => Array.from({ length: PER }, (_, k) => ({ table_catalog: 'big', table_schema: s, table_name: `t${k}`, table_type: 'MANAGED', comment: '' })));
  w.deps = {
    query: async (sql) => {
      if (/information_schema\.catalogs/i.test(sql)) return [{ catalog_name: 'big', comment: '' }];
      if (/GROUP BY catalog_name/i.test(sql)) return [{ catalog_name: 'big', n: SCHEMAS * PER }];
      if (/GROUP BY table_catalog/i.test(sql)) return [{ table_catalog: 'big', n: SCHEMAS * PER }];
      if (/\.schemata/i.test(sql)) return schemaRows;
      if (/\.tables/i.test(sql)) return tableRows;
      return [];
    },
    ask: async (prompt) => {
      const lines = [...String(prompt).matchAll(/^(\d+)\. /gm)];
      const isTables = /TABLES:/.test(prompt);
      if (isTables) { w.tableCalls += 1; w.live += 1; w.peak = Math.max(w.peak, w.live); }
      await sleep(isTables ? 20 + lines.length : 30);
      if (isTables) w.live -= 1;
      if (/CATALOGS:/.test(prompt)) return lines.map(([, n]) => `${n}|p|b`).join('\n');
      if (isTables) return lines.map(([, n]) => `${n}|p|m`).join('\n');
      return lines.map(([, n]) => `${n}|b`).join('\n');
    },
    now: () => Date.now(),
  };
  return w;
}

function plantedAtFour() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'req0875-'));
  const src = fs.readFileSync(path.join(lib, 'scopeClassify.js'), 'utf8')
    .replace('const TABLE_AT_ONCE = 9;', 'const TABLE_AT_ONCE = 4;')
    .replace(/require\('\.\/(\w+)'\)/g, (m, n) => `require(${JSON.stringify(path.join(lib, n))})`)
    .replace(/require\('\.\.\/\.\.\/frontend\/([^']+)'\)/g, (m, p) => `require(${JSON.stringify(path.resolve(lib, '../../frontend', p))})`);
  const file = path.join(dir, 'scopeClassifyPlanted.js');
  fs.writeFileSync(file, src);
  return require(file);
}

test('REQ-0875 must-keep: a 4,980-table pick runs its table calls 9 at a time, never more, and one request sorts them', async () => {
  const { classifyScope } = require('../lib/scopeClassify');
  await classifyScope(world().deps, { budgetMs: 450 });
  await classifyScope(world().deps, { budgetMs: 450 });
  const w = world();
  await classifyScope(w.deps, { budgetMs: 450 });
  assert.equal(w.peak, 9);
  assert.ok(w.tableCalls >= 17, `table calls ${w.tableCalls}`);
});

test('REQ-0875 must-fail: a planted copy at 4 at a time peaks at 4, the old pool the row replaced', async () => {
  const w = world();
  await plantedAtFour().classifyScope(w.deps, { budgetMs: 450 });
  assert.equal(w.peak, 4);
});
