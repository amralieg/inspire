import test from 'node:test';
import assert from 'node:assert/strict';
import { spec } from '../walk793.mjs';

const fakePage = (tablesPerSchema, schemas = 4) => ({
  async evaluate(fn, arg) {
    const real = globalThis.fetch;
    globalThis.fetch = async (u, init) => {
      const url = String(u);
      let body;
      if (url.endsWith('/schemas')) body = { schemas: Array.from({ length: schemas }, (_, i) => ({ name: `s${i}` })), count: schemas };
      else if (url.startsWith('/api/tables/')) body = { tables: [], count: tablesPerSchema, truncated: false };
      else if (url === '/api/run/check' && init?.method === 'POST') body = { permissions: [], warnings: [] };
      return { ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body) };
    };
    try { return await fn(arg); } finally { globalThis.fetch = real; }
  },
});
const walk = async (page, a) => { await spec.steps(page, a); return spec.expect(); };

test('REQ-793: a fast settled check on a small scope fails the walk by default', async () => {
  const failures = await walk(fakePage(5), { scope: 'small_catalog' });
  assert.ok(failures.some((f) => /20 tables, under the 1000/.test(f)), JSON.stringify(failures));
});

test('REQ-793: a scope of thousands of tables that settles inside the bound passes', async () => {
  const failures = await walk(fakePage(600), { scope: 'big_catalog' });
  assert.deepEqual(failures, []);
});

test('REQ-793: --tables-expected cannot lower the scale floor', async () => {
  const failures = await walk(fakePage(5), { scope: 'small_catalog', 'tables-expected': '10' });
  assert.ok(failures.some((f) => /under the 1000/.test(f)));
});
