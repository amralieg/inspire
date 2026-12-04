import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { proposeChunks, mergeDuplicates } from '../src/lib/domainsAsk.js';

test('C36-W1a-01: proposing domains for 4,907 tables runs chunks concurrently (<=6 in flight), places every table once, and joins in linear time', async () => {
  const tables = Array.from({ length: 4907 }, (_, i) => ({ name: `c.s.t${i}` }));
  let inflight = 0;
  let max = 0;
  const ask = async (body) => {
    inflight += 1; max = Math.max(max, inflight);
    await new Promise((r) => setTimeout(r, 50));
    inflight -= 1;
    const doms = Array.from({ length: 10 }, (_, d) => ({ name: `D${d}`, tables: [], subdomains: [{ name: `Sa${d}`, tables: [] }, { name: `Sb${d}`, tables: [] }] }));
    body.tables.forEach((t, i) => { const d = doms[i % 10]; d.tables.push(t.name); d.subdomains[i % 2].tables.push(t.name); });
    return { domains: doms };
  };
  let calls = 0;
  let lastDone = 0;
  const t0 = Date.now();
  const res = await proposeChunks({ tables, size: 100, ask, keepOf: (found) => found.map((d) => ({ name: d.name })), onAnswer: (found, done) => { calls += 1; lastDone = Math.max(lastDone, done); } });
  assert.ok(Date.now() - t0 < 1000, `took ${Date.now() - t0} ms`);
  assert.ok(max >= 2 && max <= 6, `max in flight ${max}`);
  assert.equal(calls, 50);
  assert.equal(lastDone, 50);
  const seen = res.found.flatMap((d) => d.tables);
  assert.equal(seen.length, 4907);
  assert.equal(new Set(seen).size, 4907);

  const many = Array.from({ length: 487 }, (_, i) => ({ name: `dom${i}x`, tables: [], subdomains: [{ name: `sub${i}x`, tables: [] }] }));
  tables.forEach((t, i) => { const d = many[i % 487]; d.tables.push(t.name); d.subdomains[0].tables.push(t.name); });
  const t1 = Date.now();
  const merged = mergeDuplicates(many);
  assert.ok(Date.now() - t1 < 300, `merge took ${Date.now() - t1} ms`);
  assert.ok(merged.length <= 25);
  const all = merged.flatMap((d) => d.tables);
  assert.equal(all.length, 4907);
  assert.equal(new Set(all).size, 4907);

  const src = readFileSync('src/components/startWizard/DomainsStep.jsx', 'utf8');
  assert.ok(src.includes('proposeChunks('));
  assert.ok(!src.includes('for (let i = 0; i < total; i += 1)'));
});
