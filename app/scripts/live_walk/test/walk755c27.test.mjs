import test from 'node:test';
import assert from 'node:assert/strict';
import { verdict } from '../walk755c27.mjs';

const GOOD = { candidates: '12', finals: '8', provisional: 3, all: 11, live: '8 use cases', body: 'Step 4 Skipped: no time column', pending: 2 };

test('REQ-755-c27 walker: candidates in SQL, provisional cards, the run count, a skipped step and a pending artifact must all show', () => {
  assert.deepEqual(verdict(GOOD), []);
});

test('REQ-755-c27 walker: each missing part of the one run is its own failure', () => {
  assert.match(verdict({ ...GOOD, candidates: '0' }).join('|'), /agent wrote none/);
  assert.match(verdict({ ...GOOD, provisional: 0, finals: '0' }).join('|'), /no provisional card/);
  assert.match(verdict({ ...GOOD, live: '5 use cases' }).join('|'), /differs from the run/);
  assert.match(verdict({ ...GOOD, body: 'Step 4 Done' }).join('|'), /no skipped step/);
  assert.match(verdict({ ...GOOD, pending: 0 }).join('|'), /no pending artifact/);
});
