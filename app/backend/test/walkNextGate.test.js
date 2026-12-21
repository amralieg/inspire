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

test('REQ-764: reachStep waits for the last step before pressing Next (must-fail on the base walk: it clicked a Next that is gone and timed out)', async () => {
  const { reachStep, watchSession } = await import('../../scripts/live_walk/nextGate.mjs');
  let clicks = 0; let shown = false;
  const page = { locator: () => ({ waitFor: async () => { if (!shown) throw new Error('timeout'); } }), getByRole: () => ({ isVisible: async () => true }) };
  const lateStep = { locator: () => ({ waitFor: async () => { if (clicks < 1) { clicks += 0; } } }), getByRole: () => ({ isVisible: async () => true }) };
  // step already on screen after a slow render: no Next is pressed
  let pressed = 0;
  await reachStep(lateStep, '[x]', async () => { pressed += 1; });
  assert.equal(pressed, 0);
  // step appears only after one Next
  await reachStep(page, '[x]', async () => { pressed += 1; shown = true; });
  assert.equal(pressed, 1);
  // the laptop viewport watches the launched session, not an empty one
  assert.equal(watchSession({}, { session: '77' }), '77');
  assert.equal(watchSession({ session: '5' }, { session: '77' }), '5');
});

test('REQ-764: reachStep never presses a Next that is gone while the last step is still rendering (must-fail on the previous walk: it pressed Next after the 8 s wait and timed out)', async () => {
  const { reachStep } = await import('../../scripts/live_walk/nextGate.mjs');
  let waits = 0; let pressed = 0;
  const page = { locator: () => ({ waitFor: async () => { if (++waits < 3) throw new Error('timeout'); } }), getByRole: () => ({ isVisible: async () => false }) };
  await reachStep(page, '[x]', async () => { pressed += 1; });
  assert.equal(pressed, 0);
  assert.equal(waits, 3);
});

test('REQ-764: the walk waits for the Start button on the last step, never for a matchReview root the installed wizard does not render (must-fail on the previous walk)', async () => {
  const { LAST_STEP } = await import('../../scripts/live_walk/nextGate.mjs');
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../scripts/live_walk/walk764765.mjs'), 'utf8');
  assert.equal(LAST_STEP, '[data-wiz-start]');
  assert.ok(!src.includes('matchReview'));
  assert.ok(src.includes('reachStep(page, LAST_STEP, next)'));
});

test('REQ-764: Review and start is checked by counting use cases per run plus unmapped, not by finding every name (must-fail on the previous walk: the page shows only the first use case of each run)', async () => {
  const { reviewUseCaseCount } = await import('../../scripts/live_walk/nextGate.mjs');
  assert.equal(reviewUseCaseCount('1. A\nUse cases: Revenue by customer tier: x (+2)\n2. B\nUse cases: Product margin: y\nNo supporting data: 1 use case\n'), 5);
  assert.equal(reviewUseCaseCount('nothing'), 0);
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../scripts/live_walk/walk764765.mjs'), 'utf8');
  assert.ok(src.includes('reviewUseCaseCount(t)'));
  assert.ok(!src.includes("t.includes(u.split(':')[0])"));
});

test('REQ-764: Review and start is polled until the use cases are assigned, and a timeout carries the page text (must-fail on the previous walk: it read the text once, while the step still said Loading this step)', async () => {
  const { awaitReviewCount, reviewUseCaseCount } = await import('../../scripts/live_walk/nextGate.mjs');
  const pages = ['Loading this step', 'Loading this step', 'Use cases: A (+2)\nUse cases: B\nNo supporting data: 1 use case'];
  let i = 0;
  assert.equal(await awaitReviewCount(async () => pages[Math.min(i++, 2)], reviewUseCaseCount, 5, { sleep: async () => {} }), 5);
  assert.equal(i, 3);
  await assert.rejects(awaitReviewCount(async () => 'Loading this step', reviewUseCaseCount, 5, { tries: 2, sleep: async () => {} }), /0 of 5 typed use cases; page text: Loading this step/);
  const src = require('node:fs').readFileSync(require('node:path').join(__dirname, '../../scripts/live_walk/walk764765.mjs'), 'utf8');
  assert.ok(src.includes('awaitReviewCount(() => text(page), (t) => reviewUseCaseCount(t), CASES.length)'));
  assert.ok(!src.includes('const n = reviewUseCaseCount(t)'));
});
