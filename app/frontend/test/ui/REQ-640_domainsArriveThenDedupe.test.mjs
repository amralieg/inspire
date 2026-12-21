// REQ-640: domains show as each chunk answers (progress n of N), then a dedupe pass reports "X found, merged to Y"; a failed chunk is retried in halves, never silently skipped.
// Runs the real chunk pool and merge code (src/lib/domainsAsk.js) with a fake route.
import test from 'node:test';
import assert from 'node:assert/strict';
import { askDomains, proposeChunks, mergeDuplicates } from '../../src/lib/domainsAsk.js';

const tables = (n) => Array.from({ length: n }, (_, i) => ({ name: `main.s.t${i}` }));
const dom = (name, ts) => ({ name, tables: ts, subdomains: [] });

test('REQ-640: onAnswer fires once per chunk, in order, with the domains found so far, before the last chunk has answered', async () => {
  const seen = [];
  let lastAnswered = false;
  const ask = async ({ tables: ts }) => {
    const idx = Number(ts[0].name.split('t')[1]) / 2;
    if (idx === 3) { await new Promise((r) => setTimeout(r, 30)); lastAnswered = true; }
    return { domains: [dom(`D${idx}`, ts.map((t) => t.name))] };
  };
  const r = await proposeChunks({ tables: tables(8), size: 2, ask, keepOf: (f) => f.map((d) => d.name), limit: 1, onAnswer: (found, done) => { seen.push({ n: found.length, done, lastAnswered }); } });
  assert.deepEqual(seen.map((s) => s.done), [1, 2, 3, 4], 'progress moves n of N');
  assert.deepEqual(seen.map((s) => s.n), [1, 2, 3, 4], 'tiles grow as each chunk answers');
  assert.equal(seen[0].lastAnswered, false, 'the first domains are shown before the last chunk answers');
  assert.equal(r.skipped, 0);
});

test('REQ-640: after the last chunk the dedupe pass reports found vs merged (names differing in case or a plural s join)', () => {
  const found = [dom('Orders', ['a', 'b']), dom('orders', ['b', 'c']), dom('Plant Site', ['d']), dom('Plant Sites', ['e']), dom('Finance', ['f'])];
  const merged = mergeDuplicates(found);
  assert.equal(found.length, 5);
  assert.equal(merged.length, 3);
  assert.deepEqual(merged.find((d) => d.name === 'Orders').tables.sort(), ['a', 'b', 'c'], 'no table lost or doubled');
  assert.equal(`${found.length} found, merged to ${merged.length}.`, '5 found, merged to 3.');
});

test('REQ-640: a chunk the proxy kills is asked again in halves until it answers; no table is skipped', async () => {
  const calls = [];
  const post = async (_route, body) => {
    calls.push(body.tables.length);
    if (body.tables.length > 2) throw new Error('504');
    return { domains: [dom('X', body.tables.map((t) => t.name))] };
  };
  const got = await askDomains(post, '/r', { tables: tables(8) });
  const placed = got.domains.flatMap((d) => d.tables).sort();
  assert.deepEqual(placed, tables(8).map((t) => t.name).sort(), 'every table placed');
  assert.ok(calls[0] === 8 && calls.length > 1, 'the big call was retried smaller');
});

test('REQ-640: a single table that fails is asked once more, and a chunk that never answers is counted as skipped, not hidden', async () => {
  let n = 0;
  const post = async () => { n += 1; throw new Error('504'); };
  await assert.rejects(() => askDomains(post, '/r', { tables: tables(1) }));
  assert.equal(n, 2, 'one call plus the one retry');
  const r = await proposeChunks({ tables: tables(4), size: 2, ask: async ({ tables: ts }) => { if (ts[0].name.endsWith('t2')) throw new Error('x'); return { domains: [dom('A', ts.map((t) => t.name))] }; }, keepOf: () => [], onAnswer: () => {}, limit: 1 });
  assert.equal(r.skipped, 1);
});
