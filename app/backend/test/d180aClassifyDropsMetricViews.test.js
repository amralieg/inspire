'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { classifyScope } = require('../lib/scopeClassify');

const walk = (nodes, fn) => nodes.forEach((n) => { fn(n); walk(n.children || [], fn); });

test('D-180A: the Classify step never lists a metric view, in either spelling', async () => {
  const rows = [['orders', 'MANAGED'], ['mv_a', 'METRIC_VIEW'], ['mv_b', 'metric view']];
  const world = {
    query: async (sql) => {
      if (/GROUP BY table_catalog/i.test(sql)) return [{ table_catalog: 'main', n: 3 }];
      if (/GROUP BY catalog_name/i.test(sql)) return [{ catalog_name: 'main', n: 1 }];
      if (/information_schema\.catalogs/i.test(sql)) return [{ catalog_name: 'main', comment: '' }];
      if (/\.schemata/i.test(sql)) return [{ catalog_name: 'main', schema_name: 'a', comment: '' }];
      if (/\.tables/i.test(sql)) return rows.map(([n, t]) => ({ table_catalog: 'main', table_schema: 'a', table_name: n, table_type: t, comment: '' }));
      return [];
    },
    ask: async (prompt) => [...String(prompt).matchAll(/^(\d+)\. /gm)].map(([, n]) => `${n}|b`).join('\n'),
    now: () => 0,
  };
  const out = await classifyScope(world, {});
  const names = [];
  walk(out.catalogs, (n) => { if (n.level === 'table') names.push(n.name); });
  assert.ok(names.some((n) => /orders$/.test(n)));
  assert.equal(names.filter((n) => /mv_/.test(n)).length, 0);
});
