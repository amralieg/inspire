'use strict';
// REQ-641 / T-641: the live walk's first-paint verdict. Links is prefetched hidden from the end of Classify (REQ-603), so Next on at the Links
// first paint is right when its read is done; the failure is Next on while a loading note shows (must-fail on the base: it flagged every settled Links).
const test = require('node:test');
const assert = require('node:assert/strict');

const off = { disabled: true, busy: false };
test('T-641: Links first paint with Next on and the read settled passes; Classify and Domains must still be off', async () => {
  const { firstPaintFailures } = await import('../../scripts/live_walk/walk641Verdict.mjs');
  assert.deepEqual(firstPaintFailures({ tree: off, links: { disabled: false, busy: false }, domains: off }, []), []);
  assert.deepEqual(firstPaintFailures({ tree: { disabled: false, busy: false }, links: off, domains: off }, []), ['T-641: Next was enabled at the first paint of tree']);
  assert.deepEqual(firstPaintFailures({ tree: off, links: off, domains: { disabled: false, busy: false } }, []), ['T-641: Next was enabled at the first paint of domains']);
});

test('T-641: Next on while the links read is loading fails, at the first paint or later; a step never seen fails', async () => {
  const { firstPaintFailures } = await import('../../scripts/live_walk/walk641Verdict.mjs');
  assert.equal(firstPaintFailures({ tree: off, links: { disabled: false, busy: true }, domains: off }, []).length, 1);
  assert.deepEqual(firstPaintFailures({ tree: off, links: off, domains: off }, ['links']), ['T-641: Next was enabled while links was still loading']);
  assert.deepEqual(firstPaintFailures({ tree: off, domains: off }, []), ['T-641: Next was never seen at the first paint of links']);
});
