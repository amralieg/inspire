import test from 'node:test';
import assert from 'node:assert/strict';
import { openedRunReads } from '../src/lib/runPages.js';
import { prefetchReads, takePrefetched } from '../src/lib/apiClient.js';

const store = (o) => ({ getItem: (k) => (k in o ? o[k] : null) });
const saved = store({ db_inspire_database: 'main.inspire', db_warehouse_id: 'wh1' });

test('REQ-1539: a Review link with saved settings names its results and use cases reads at boot, in the order the page asks them', () => {
  assert.deepEqual(openedRunReads('#/review/42', saved), [
    '/api/inspire/results?inspire_database=main.inspire&warehouse_id=wh1&session_id=42',
    '/api/inspire/usecases?inspire_database=main.inspire&warehouse_id=wh1&session_id=42',
  ]);
  assert.deepEqual(openedRunReads('#/review/42/AI01-UC01', saved), []);
  assert.deepEqual(openedRunReads('#/review/42', store({})), []);
  assert.deepEqual(openedRunReads('#/run', saved), []);
});

test('REQ-1539: a prefetched read is handed out once, and a failed one hands out nothing', async () => {
  const seen = [];
  prefetchReads(['/a', '/b'], (url) => { seen.push(url); return url === '/a' ? Promise.resolve({ ok: 1 }) : Promise.reject(new Error('down')); });
  assert.deepEqual(seen, ['/a', '/b']);
  assert.deepEqual(await takePrefetched('/a'), { ok: 1 });
  assert.equal(takePrefetched('/a'), undefined);
  assert.equal(await takePrefetched('/b'), null);
  assert.equal(takePrefetched('/c'), undefined);
});
