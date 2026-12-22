import test from 'node:test';
import assert from 'node:assert/strict';
import { proposeChunks } from '../src/lib/domainsAsk.js';

const tables = ['a.b.t1', 'a.b.t2', 'a.b.t3', 'a.b.t4'];
const run = (ask) => proposeChunks({ tables, size: 2, ask, keepOf: () => [], onAnswer: () => true });

test('REQ-640: a chunk that fails once is retried, not skipped', async () => {
  const calls = new Map();
  const ask = async ({ tables: t }) => { const n = (calls.get(t[0]) || 0) + 1; calls.set(t[0], n); if (t[0] === 'a.b.t3' && n === 1) throw new Error('timeout'); return { domains: [{ name: `D${t[0]}`, tables: t }] }; };
  const r = await run(ask);
  assert.equal(r.skipped, 0);
  assert.equal(r.found.length, 2);
});

test('REQ-640: a chunk that fails twice is counted as skipped, never hidden', async () => {
  const r = await run(async ({ tables: t }) => { if (t[0] === 'a.b.t3') throw new Error('down'); return { domains: [{ name: 'D', tables: t }] }; });
  assert.equal(r.skipped, 1);
});
