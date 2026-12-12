'use strict';
// BUG-C52-CLASSIFY (REQ-587 W4, D587-4): the model may call every schema of a kept business catalog "technical"; the tree must not
// leave a kept catalog with nothing in it (Next disabled, nothing selected). Such a verdict is unsure: kept, reason "unsure, kept".
const test = require('node:test');
const assert = require('node:assert/strict');
const { classifyScope } = require('../lib/scopeClassify');

const rows = (sql) => {
  if (/information_schema\.catalogs/i.test(sql)) return [{ catalog_name: 'biz', comment: '' }];
  if (/information_schema\.schemata/i.test(sql)) return [{ catalog_name: 'biz', schema_name: 'walk', comment: '' }];
  if (/information_schema\.tables/i.test(sql)) return ['orders', 'customers', 'products', 'invoices'].map((n) => ({ table_catalog: 'biz', table_schema: 'walk', table_name: n, table_type: 'MANAGED', comment: '' }));
  return [];
};
const ask = async (prompt) => {
  if (/CATALOGS:/.test(prompt)) return '1|p|b';
  if (/SCHEMAS of/.test(prompt)) return '1|t';
  return [1, 2, 3, 4].map((i) => `${i}|p|m`).join('\n');
};

test('BUG-C52-CLASSIFY: a kept catalog whose every schema the model calls technical keeps its schemas (unsure, kept) and its tables', async () => {
  const out = await classifyScope({ query: async (s) => rows(s), ask, now: () => 0 }, { budgetMs: 90000 });
  const cat = out.catalogs[0];
  assert.equal(cat.in, true);
  assert.equal(cat.children[0].in, true);
  assert.equal(cat.children[0].reason, 'unsure, kept');
  assert.ok(cat.children[0].children.every((t) => t.in === true));
});
