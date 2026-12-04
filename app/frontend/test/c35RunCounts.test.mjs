// c35 (RC7W-W3-05b, T-RES-09, REQ-766): one run, one list, one set of counts on every screen.
// Fail-pre: the stored quality bar beat the list, the footnote counted the value store (stale ids), and the effort saved read 0 MVPs while they loaded.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runCountsOf } from '../src/lib/runCounts.js';
import { runOutcomeOf } from '../src/lib/runOutcome.js';
import { qualityBarCountText } from '../src/lib/qualityBarWording.js';
import { consultantSaved } from '../src/lib/consultantSaved.js';

const ids = ['u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8'];
const list = ids.map((id, i) => ({ id, meets_quality_bar: i < 2 ? 'Y' : i < 7 ? 'N' : 'Y', gone: id === 'u8' }));
const archived = (uc) => uc.gone;
const status = { u1: 'calculated', u2: 'calculated', u3: 'estimated', u4: 'calculated', s1: 'estimated', s2: 'calculated', s3: 'none' };
const valued = (uc) => ['calculated', 'estimated', 'measured'].includes(status[uc.id]);
const live = { kind: 'mvp', live: true };
const opts = (extra = {}) => ({ archived, valued, mvpState: (uc) => (uc.id === 'u1' ? live : null), ...extra });
const stored = { quality_bar: { mode: 'Good', found: 10, meets: 6 } };

test('every count source agrees on the one list', () => {
  const c = runCountsOf(list, opts());
  assert.deepEqual([c.useCases, c.meets, c.notWorkedOut, c.mvpsLive], [7, 2, 3, 1]);
  const outcome = runOutcomeOf(stored, { found: c.found, meets: c.meets });
  assert.deepEqual([outcome.found, outcome.meets], [7, 2]);
});

test('the quality bar reads "Good quality bar" even when the stored bar names no mode', () => {
  assert.equal(qualityBarCountText(7, 2), '2 of 7 use cases meet the Good quality bar');
  assert.equal(qualityBarCountText(7, 2, 'High'), '2 of 7 use cases meet the High quality bar');
});

test('the effort saved is the same on two loads and never counts MVPs that have not loaded', () => {
  const first = runCountsOf(list, opts({ mvpsLoaded: false }));
  assert.equal(first.mvpsLive, null);
  const a = runCountsOf(list, opts());
  const b = runCountsOf(list, opts());
  assert.deepEqual(a, b);
  assert.equal(consultantSaved({ use_cases: a.useCases, mvps: a.mvpsLive }).hours, 7 * 6 + 80);
});
