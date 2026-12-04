'use strict';
// c34_dom3 (REQ-766, RC7W-D2-03): a catalog the person cannot USE is listed by system.information_schema (215 tables) but its own
// information_schema refuses the read. The classify tree must not claim those tables: the catalog reads "You cannot read this catalog",
// is out with 0 tables, and is named in `unreadable` (the REQ-593 C3 shape of the plan routes). Written first, fails on b4534f81c.
const test = require('node:test');
const assert = require('node:assert/strict');
const { classifyScope } = require('../lib/scopeClassify');

const denied = () => Object.assign(new Error('[INSUFFICIENT_PERMISSIONS] User does not have USE CATALOG on Catalog \'locked\'.'), {});
function deps() {
  return {
    query: async (sql) => {
      if (/GROUP BY/i.test(sql)) return /schemata/.test(sql) ? [{ catalog_name: 'main', n: 1 }, { catalog_name: 'locked', n: 5 }] : [{ table_catalog: 'main', n: 2 }, { table_catalog: 'locked', n: 215 }];
      if (/information_schema\.catalogs/i.test(sql)) return [{ catalog_name: 'main', comment: '' }, { catalog_name: 'locked', comment: '' }];
      if (/`locked`\.information_schema/i.test(sql)) throw denied();
      if (/\.schemata/i.test(sql)) return [{ catalog_name: 'main', schema_name: 'sales', comment: '' }];
      if (/\.tables/i.test(sql)) return ['orders', 'invoices'].map((t) => ({ table_catalog: 'main', table_schema: 'sales', table_name: t, table_type: 'MANAGED', comment: '' }));
      return [];
    },
    ask: async (prompt) => {
      const lines = [...String(prompt).matchAll(/^(\d+)\. /gm)].map(([, n]) => n);
      if (/CATALOGS:/.test(prompt)) return lines.map((n) => `${n}|p|b`).join('\n');
      if (/SCHEMAS of/.test(prompt)) return lines.map((n) => `${n}|b`).join('\n');
      return lines.map((n) => `${n}|p|m`).join('\n');
    },
    now: () => 0,
  };
}

test('RC7W-D2-03: the scope counts of a catalog the person cannot read claim no readable tables', async () => {
  const out = await classifyScope(deps(), { budgetMs: 45000 });
  const locked = out.catalogs.find((c) => c.name === 'locked');
  assert.equal(locked.tables, 0, 'not the 215 tables system.information_schema lists');
  assert.equal(locked.in, false);
  assert.equal(locked.reason, 'You cannot read this catalog');
  assert.deepEqual(out.unreadable, ['locked']);
  const main = out.catalogs.find((c) => c.name === 'main');
  assert.equal(main.in, true, 'a readable catalog still classifies');
  assert.equal(main.tables, 2);
});

test('RC7W-D2-03: a read that fails for another reason (timeout) keeps the catalog with its counted tables', async () => {
  const d = deps();
  const base = d.query;
  d.query = async (sql) => { if (/`locked`\.information_schema/i.test(sql)) throw new Error('Statement timed out'); return base(sql); };
  const out = await classifyScope(d, { budgetMs: 45000 });
  const locked = out.catalogs.find((c) => c.name === 'locked');
  assert.notEqual(locked.reason, 'You cannot read this catalog');
  assert.equal(locked.tables, 215);
  assert.deepEqual(out.unreadable, []);
});
