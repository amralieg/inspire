// C47-I41-BUG-21b: a bulk worker built before the run list reported the run currency still saves in it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runBulk } from '../../src/lib/valueBulk.js';
import { runWorker } from '../../src/lib/valueBulkRun.jsx';
import { noteRunCurrencies } from '../../src/lib/runCurrency.js';

test('runWorker built before the run list read still saves in the run currency', async () => {
  const plan = { model: 'm', drivers: [{ id: 'revenue_uplift' }], review: null };
  const puts = [];
  const apiPostJson = async (route) => (route.endsWith('/preview') ? { yearly: { total: { unit: 'AED', amount: 1 } } } : { plan });
  const apiPutJson = async (route, body) => { puts.push(body.answers); return { version: 1, yearly: { total: { unit: 'AED', amount: 1 } } }; };
  const worker = runWorker({ apiPostJson, apiPutJson, inspireDb: 'c.s', warehouseId: 'w', sessionId: 'late-1' });
  noteRunCurrencies([{ session_id: 'late-1', run_currency: 'AED' }]); // the list read lands after the worker was built
  const rows = await runBulk({ items: [{ id: 'A', table: 't' }], worker });
  assert.equal(rows[0].state, 'done');
  assert.equal(puts[0].currency, 'AED');
});
