// REQ-C47-CUJ-B-BUG-03 (B07 Bulk Calculate saves in the run currency) is covered here.
// C47-CUJ-B-BUG-03 (REQ-781, REQ-789): Bulk Calculate and auto-value save in the run's currency, not USD.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runBulk, valueWorker } from '../../src/lib/valueBulk.js';

test('C47-CUJ-B-BUG-03: bulk worker asks for the case plan and saves the answers in the run currency', async () => {
  const plan = { model: 'm', drivers: [{ id: 'revenue_uplift' }], review: null };
  const posts = []; const puts = [];
  const post = async (route, body) => { posts.push({ route, body }); return route.endsWith('/preview') ? { yearly: { total: { unit: 'AED', amount: 1 } } } : { plan }; };
  const save = async (id, table, answers) => { puts.push(answers); return { yearly: { total: { unit: 'AED', amount: 1 } }, answers }; };
  const worker = valueWorker({ apiPostJson: post, inspireDatabase: 'c.s', warehouseId: 'w', sessionId: 1, save, currency: 'AED' });
  const rows = await runBulk({ items: [{ id: 'A', table: 't' }], worker });
  assert.equal(rows[0].state, 'done');
  assert.equal(posts[0].body.currency, 'AED', 'the case plan is asked in the run currency');
  assert.equal(puts[0].currency, 'AED', 'the saved answers carry the run currency');
});
