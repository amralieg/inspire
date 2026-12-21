// REQ-640 (Amr 2 Dec): domains show as they arrive with a moving n-of-N progress, then a dedupe pass ("X found, merged to Y"); a failed chunk is retried, never skipped.
// Row-named proof (ALREADY-ON-DEV: 23fa265ff, f708d6d4b, 8fac48229). Pure logic of src/lib/domainsAsk.js; the UI tiles are covered by ui/d4Domains.ui.test.mjs T-640-01.
import test from 'node:test';
import assert from 'node:assert/strict';
import { askDomains, proposeChunks, mergeDuplicates, joinDomains } from '../src/lib/domainsAsk.js';

const tbl = (n) => ({ name: `c.s.t${n}` });
const dom = (name, ...ts) => ({ name, tables: ts.map((t) => `c.s.t${t}`), subdomains: [{ name: 'Sub', tables: ts.map((t) => `c.s.t${t}`) }] });

test('REQ-640 domains arrive chunk by chunk: onAnswer sees found grow and done climb from 1 to N', async () => {
  const tables = Array.from({ length: 6 }, (_, i) => tbl(i));
  const seen = [];
  const r = await proposeChunks({ tables, size: 2, keepOf: () => [], limit: 1,
    ask: async ({ tables: ts }) => ({ domains: [dom(`D${ts[0].name.slice(-1)}`, Number(ts[0].name.slice(-1)))] }),
    onAnswer: (found, done) => { seen.push([found.length, done]); } });
  assert.deepEqual(seen.map((s) => s[1]), [1, 2, 3], 'progress moves 1 of 3, 2 of 3, 3 of 3');
  assert.ok(seen[0][0] >= 1 && seen[0][0] < seen[2][0], 'the first answer shows before the last');
  assert.equal(r.skipped, 0);
});
test('REQ-640 the dedupe pass joins domains that differ only in case', () => {
  const merged = mergeDuplicates([dom('Sales', 1), dom('sales', 2), dom('Ops', 3)]);
  assert.equal(merged.length, 2, 'Sales and sales are one domain');
  assert.equal(merged.find((d) => d.name.toLowerCase() === 'sales').tables.length, 2);
  assert.equal(joinDomains([dom('A', 1)], [dom('a', 2)]).length, 1);
});
test('REQ-640 must-fail: a chunk that dies is asked again in halves, so no table is skipped', async () => {
  const asked = [];
  const post = async (_r, body) => { asked.push(body.tables.length); if (body.tables.length > 1) throw new Error('proxy'); return { domains: [dom('D', Number(body.tables[0].name.slice(-1)))] }; };
  const got = await askDomains(post, '/x', { tables: [tbl(1), tbl(2), tbl(3), tbl(4)] });
  assert.deepEqual(got.domains.flatMap((d) => d.tables).sort(), ['c.s.t1', 'c.s.t2', 'c.s.t3', 'c.s.t4']);
  assert.ok(asked.includes(2) && asked.includes(1));
});
