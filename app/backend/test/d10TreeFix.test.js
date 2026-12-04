'use strict';
// d10 acceptance (REQ-587 T-587-UI-04, 05 polish, fixes 8, 9, 10 of REVIEW_d6). Written before the code; the builder may not edit this file.
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const BATCH = [{ fqn: 'c.s.orders', comment: 'Orders', columns: [] }, { fqn: 'c.s.t2', comment: '', columns: [] }];
const NAMED = /user named|the user named|named is already decided/i;

test('d10-8: tablePrompt({named:false}) has no user-named sentence; the default prompt is byte-identical to today', () => {
  const { tablePrompt } = require('../lib/appTableLabels');
  const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
  assert.equal(sha(tablePrompt(BATCH)), 'db1a5aed6603b99bc3b201afd5c3909103adbedf196ea548be7d63413a698764', 'default prompt unchanged');
  assert.match(tablePrompt(BATCH), NAMED, 'the default keeps the sentence');
  const bare = tablePrompt(BATCH, { named: false });
  assert.doesNotMatch(bare, NAMED, 'named:false drops the sentence');
  assert.match(bare, /The user's explicit input wins over any guess\./, 'the rest of the rule stays');
  assert.match(bare, /TABLES:\nSchema c\.s is production; the tables below belong to it\.\n1\. /, 'the table list stays');
});

test('d10-8: scopeClassify sends the named:false prompt without a regex replace on the rule', async () => {
  const { classifyScope } = require('../lib/scopeClassify');
  const { tablePrompt } = require('../lib/appTableLabels');
  const asks = [];
  const deps = {
    now: () => 0,
    query: async (sql) => {
      if (/information_schema\.catalogs/i.test(sql)) return [{ catalog_name: 'main', comment: '' }];
      if (/information_schema\.schemata/i.test(sql)) return [{ schema_name: 'sales', comment: '' }];
      return [{ table_schema: 'sales', table_name: 'orders', comment: 'Orders' }];
    },
    ask: async (prompt) => { asks.push(prompt); return /CATALOGS:/.test(prompt) ? '1|p|b' : /SCHEMAS of/.test(prompt) ? '1|b' : '1|p|t'; },
  };
  await classifyScope(deps, {});
  const table = asks.find((p) => /TABLES:/.test(p));
  assert.ok(table, 'a table prompt was sent');
  assert.equal(table, tablePrompt([{ fqn: 'main.sales.orders', comment: 'Orders', columns: [] }], { named: false }));
  assert.doesNotMatch(table, NAMED);
  const src = fs.readFileSync(path.join(__dirname, '../lib/scopeClassify.js'), 'utf8');
  assert.doesNotMatch(src, /\.replace\(\/, so anything/, 'no regex replace on the rule');
});

test('d10-9: WizardJoins names the bound post call postText and sends no ignored method', () => {
  const src = fs.readFileSync(path.join(__dirname, '../../frontend/src/components/startWizard/WizardJoins.jsx'), 'utf8');
  assert.match(src, /const postText = useMemo/, 'bound call is named postText');
  assert.doesNotMatch(src, /method: 'POST'/, 'the ignored method option is gone');
  assert.match(src, /apiFetch=\{postText\}/, 'RelationshipsSection still receives it as apiFetch');
});

test('d10-10: the budget also bounds the information_schema reads and the result is labelled partial', async () => {
  const { classifyScope } = require('../lib/scopeClassify');
  const cats = ['a', 'b', 'c', 'd', 'e', 'f'];
  let t = 0;
  const reads = [];
  const asks = [];
  const deps = {
    now: () => t,
    query: async (sql) => {
      if (/information_schema\.catalogs|GROUP BY/i.test(sql)) { t += 600; return cats.map((c) => ({ catalog_name: c, comment: '' })); }
      reads.push({ at: t, sql });
      t += 600; // a slow reader
      if (/\.schemata/i.test(sql)) return [{ schema_name: 's1', comment: '' }];
      return [{ table_schema: 's1', table_name: 't1', comment: '' }];
    },
    ask: async (prompt) => { asks.push(prompt); return ''; },
  };
  const out = await classifyScope(deps, { budgetMs: 1000 });
  assert.equal(out.partial, true, 'labelled partial');
  assert.match(out.partial_note || '', /still to do/i);
  assert.ok(reads.length < cats.length * 2, `reads stopped at the budget (${reads.length} of ${cats.length * 2})`);
  assert.ok(reads.every((r) => r.at < 1000), 'no read starts after the budget is spent');
  assert.equal(asks.length, 0, 'no model call after the budget');
  assert.equal(out.catalogs.length, cats.length, 'every catalog stays in the tree');
  assert.ok(out.catalogs.every((n) => typeof n.reason === 'string' && n.reason && n.in === true), 'unread catalogs are kept with a reason');
});
