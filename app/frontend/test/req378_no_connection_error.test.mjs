import test from 'node:test';
import assert from 'node:assert/strict';
import { createLimiter, queuedListing } from '../src/lib/listQueue.js';

// REQ-378 (Amr): a column search over 216 tables listed one request per schema at once; the App dropped the burst and the page showed
// "Inspire lost its connection to Databricks" once per row. With the limiter, a server that can only hold 6 requests answers every one.
test('REQ-378: 216 schema listings against a server that drops anything past 6 in flight all succeed', async () => {
  let inFlight = 0;
  const server = async (i) => {
    if (inFlight >= 6) throw new TypeError('Failed to fetch');
    inFlight += 1;
    await new Promise((r) => setTimeout(r, 1));
    inFlight -= 1;
    return i;
  };
  const limit = createLimiter(4);
  const got = await Promise.allSettled(Array.from({ length: 216 }, (_, i) => queuedListing(limit, () => server(i))));
  assert.equal(got.filter((g) => g.status === 'rejected').length, 0, 'no connection error for any schema');
});

test('REQ-378: with no limiter the same burst fails (the bug), so the proof above is not vacuous', async () => {
  let inFlight = 0;
  const server = async () => { if (inFlight >= 6) throw new TypeError('Failed to fetch'); inFlight += 1; await new Promise((r) => setTimeout(r, 1)); inFlight -= 1; };
  const got = await Promise.allSettled(Array.from({ length: 216 }, () => server()));
  assert.ok(got.some((g) => g.status === 'rejected'));
});
