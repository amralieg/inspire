import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createLimiter, queuedListing } from '../src/lib/listQueue.js';

test('REQ-793: the column reads of 5,000 tables run at most 6 at a time', async () => {
  const limit = createLimiter(6);
  let active = 0; let peak = 0;
  const read = () => new Promise((r) => { active += 1; peak = Math.max(peak, active); setImmediate(() => { active -= 1; r(); }); });
  await Promise.all(Array.from({ length: 5000 }, () => queuedListing(limit, read)));
  assert.equal(peak, 6);
});

test('REQ-793: the data filters read every table\'s columns through that limit', () => {
  const src = readFileSync(new URL('../src/components/DataFilters.jsx', import.meta.url), 'utf8');
  assert.match(src, /queuedListing\(COLUMN_LIMIT, \(\) => apiFetch\(`\/api\/inspire\/implement\/columns/);
});
