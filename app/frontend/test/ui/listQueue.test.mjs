import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createLimiter, isNetworkFailure, memoListing, queuedListing } from '../../src/lib/listQueue.js';

// REQ-378: a whole-catalog pick lists every schema; the listing requests must not all be in flight at once.
test('the limiter keeps at most N listing requests in flight, and runs the rest as they finish', async () => {
  const limit = createLimiter(3);
  let inFlight = 0;
  let peak = 0;
  const one = (i) => limit(async () => { inFlight += 1; peak = Math.max(peak, inFlight); await new Promise((r) => setTimeout(r, 5)); inFlight -= 1; return i; });
  const got = await Promise.all(Array.from({ length: 20 }, (_, i) => one(i)));
  assert.equal(peak, 3, 'at most 3 at once (a planted burst of 20 would show 20)');
  assert.deepEqual(got, Array.from({ length: 20 }, (_, i) => i));
});

test('a network failure is tried once more; a refusal from the App is not retried', async () => {
  let calls = 0;
  const flaky = () => { calls += 1; return calls === 1 ? Promise.reject(Object.assign(new TypeError('Failed to fetch'), {})) : Promise.resolve('ok'); };
  assert.equal(await queuedListing(createLimiter(3), flaky), 'ok');
  assert.equal(calls, 2);
  let refused = 0;
  const denied = () => { refused += 1; return Promise.reject(Object.assign(new Error('User does not have USE SCHEMA'), { status: 403 })); };
  await assert.rejects(queuedListing(createLimiter(3), denied));
  assert.equal(refused, 1, 'no retry for a refusal');
  assert.equal(isNetworkFailure(new Error('Failed to fetch')), true);
  assert.equal(isNetworkFailure(Object.assign(new Error('Failed to fetch'), { status: 500 })), false);
});

// REQ-793: ticking 100 schemas re-ran the table count for every tick: one unbounded /api/tables per schema per tick (about 5,000 calls), the browser ran out of connections.
test('REQ-793: a schema count is asked once while it is fresh, asked again after the time is up or a failure', async () => {
  const cache = new Map();
  let calls = 0; let t = 0;
  const load = () => { calls += 1; return Promise.resolve(50); };
  const got = await Promise.all(Array.from({ length: 100 }, () => memoListing(cache, 'c.s0|wh', load, () => t, 60000)));
  assert.equal(calls, 1, 'one request for 100 asks (the unfixed hook asked 100 times)');
  assert.deepEqual([...new Set(got)], [50]);
  t = 61000; await memoListing(cache, 'c.s0|wh', load, () => t, 60000);
  assert.equal(calls, 2, 'asked again once stale');
  let fails = 0;
  await assert.rejects(memoListing(cache, 'c.bad|wh', () => { fails += 1; return Promise.reject(new Error('x')); }, () => t, 60000));
  await assert.rejects(memoListing(cache, 'c.bad|wh', () => { fails += 1; return Promise.reject(new Error('x')); }, () => t, 60000));
  assert.equal(fails, 2, 'a failure is not remembered');
});

test('REQ-793: the wizard table count goes through the limiter and the cache, never an unbounded fetch per tick', () => {
  const wiz = readFileSync(new URL('../../src/components/startWizard/StartWizard.jsx', import.meta.url), 'utf8');
  const hook = wiz.slice(wiz.indexOf('function useTableCount'), wiz.indexOf('export default function StartWizard'));
  assert.match(hook, /memoListing\(/, 'the schema count is cached');
  assert.match(hook, /queuedListing\(/, 'and limited');
  assert.doesNotMatch(hook, /if \(s\) return apiFetch/, 'no bare apiFetch per schema');
});
