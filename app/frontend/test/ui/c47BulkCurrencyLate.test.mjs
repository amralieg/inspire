// C47-I41-BUG-21b: runWorker passes the run currency as a getter; a worker built before the run list reported it still saves in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runBulk, valueWorker } from '../../src/lib/valueBulk.js';

test('bulk worker reads the run currency per row, after the worker was built', async () => {
  const plan = { model: 'm', drivers: [{ id: 'revenue_uplift' }], review: null };
  const posts = []; const puts = []; let known = 'USD';
  const post = async (route, body) => { posts.push(body); return route.endsWith('/preview') ? { yearly: { total: { unit: 'AED', amount: 1 } } } : { plan }; };
  const save = async (id, table, answers) => { puts.push(answers); return { yearly: { total: { unit: 'AED', amount: 1 } }, answers }; };
  const worker = valueWorker({ apiPostJson: post, inspireDatabase: 'c.s', warehouseId: 'w', sessionId: 1, save, currency: () => known });
  known = 'AED'; // the run list lands after the worker was built
  const rows = await runBulk({ items: [{ id: 'A', table: 't' }], worker });
  assert.equal(rows[0].state, 'done');
  assert.equal(posts[0].currency, 'AED');
  assert.equal(puts[0].currency, 'AED');
});
