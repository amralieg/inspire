'use strict';
// C78-AUD03-W05-TECHTABLE: the live walk's Next gate fails at once on a disabled Next with a reason, and includes the Excluded tables it needs.
const test = require('node:test');
const assert = require('node:assert/strict');

const loc = (texts = [], counts = {}) => ({
  allInnerTexts: async () => texts,
  count: async () => counts.n ?? 0,
});
function fakePage({ disabledFor = Infinity, reasons = [] } = {}) {
  const p = { waits: 0, polls: 0 };
  const btn = { isDisabled: async () => { p.polls += 1; return p.polls <= disabledFor; } };
  p.getByRole = () => btn;
  p.locator = () => loc(reasons);
  p.waitForTimeout = async () => { p.waits += 1; };
  return p;
}

test('C78-AUD03-W05-TECHTABLE: a disabled Next with a reason throws at once, naming the reason (must-fail on the base: it polled 600 s)', async () => {
  const { waitNext } = await import('../../scripts/live_walk/nextGate.mjs');
  const page = fakePage({ reasons: ['Switch at least two tables in to go on.'] });
  await assert.rejects(waitNext(page, { step: 'W04_classify' }), /Next is disabled on W04_classify: Switch at least two tables in to go on\./);
  assert.equal(page.waits, 0, 'no waiting');
});

test('C78-AUD03-W05-TECHTABLE: a Next that is only busy (no reason) is waited for, then returned; a never-ready Next fails after the steps', async () => {
  const { waitNext } = await import('../../scripts/live_walk/nextGate.mjs');
  const busy = fakePage({ disabledFor: 3 });
  await waitNext(busy, { steps: 10, ms: 1 });
  assert.equal(busy.waits, 3);
  await assert.rejects(waitNext(fakePage(), { steps: 2, ms: 1 }), /stayed disabled/);
});

test('C78-AUD03-W05-TECHTABLE: includeExcluded ticks the Excluded table (else its schema) and presses Include selected', async () => {
  const { includeExcluded } = await import('../../scripts/live_walk/nextGate.mjs');
  const clicks = []; const checks = [];
  const present = new Set(['c.s.t1', 'c.s2']);
  const page = { locator: () => ({ locator: (sel) => {
    const fqn = /"(.+)"/.exec(sel)[1];
    return { count: async () => (present.has(fqn) ? 1 : 0), getByRole: () => ({ check: async () => checks.push(fqn) }) };
  }, getByRole: () => ({ click: async () => clicks.push('Include selected') }) }) };
  const moved = await includeExcluded(page, ['c.s.t1', 'c.s2.t2', 'c.s3.t3']);
  assert.deepEqual(moved, ['c.s.t1', 'c.s2']);
  assert.deepEqual(checks, moved);
  assert.deepEqual(clicks, ['Include selected']);
});
