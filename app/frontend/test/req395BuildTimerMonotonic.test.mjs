import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mvpProgressSummary } from '../src/lib/mvpProgress.js';

const CREATED = '2026-01-01T00:00:00Z';
const BASE = Date.parse(CREATED);
const seconds = (text) => { const m = /(?:(\d+)m )?(\d+)s/.exec(text); return Number(m[1] || 0) * 60 + Number(m[2]); };
const spanAt = (offsetMs, created = CREATED) => mvpProgressSummary([], { status: 'building_outputs', created_at: created }, { now: BASE + offsetMs }).span;

test('REQ-395: a running build reports "Running for" from its creation time', () => {
  assert.match(spanAt(18000), /^Running for /);
});

test('REQ-395: the elapsed time of a build never goes backwards across polls and reloads', () => {
  const polls = [11000, 18000, 18000, 273000, 484000].map((ms) => seconds(spanAt(ms)));
  assert.deepEqual(polls, [...polls].sort((a, b) => a - b));
  assert.equal(polls[4], 484);
});

test('REQ-395 must-fail: a span restarted from a later start does go backwards, so the poll order is what proves it', () => {
  const restarted = seconds(spanAt(18000, '2026-01-01T00:00:07Z'));
  assert.ok(restarted < seconds(spanAt(18000)));
});
