// REQ-1204: value-map tags never sit on the tier names down the left axis, even in the dense left cluster.
import test from 'node:test';
import assert from 'node:assert/strict';
import { placeTags } from '../src/lib/valueMapTags.js';

const W = 900, H = 380;
const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const measure = (t) => t.length * 9;
const tierName = [66, 150, 66 + 70, 165]; // a tier name at the left axis
const circles = Array.from({ length: 6 }, (_, i) => ({ no: `AI001UC00${i}`, t: `UC00${i}`, cx: 80 + i * 14, cy: 175 + (i % 2) * 4, r: 8 }));
const boxOf = (g) => [g.x - (measure(g.t) + 4) / 2, g.y - 12, g.x + (measure(g.t) + 4) / 2, g.y + 2];
const onName = (tags) => tags.filter((g) => hit(boxOf(g), tierName)).length;

test('REQ-1204 must-keep: with the tier-name box passed as an obstacle no tag lands on it', () => {
  assert.equal(onName(placeTags(circles, W, H, { leaders: true, measure, avoid: [tierName] })), 0);
});

test('REQ-1204 must-fail control: without the obstacle the same cluster does put a tag on the tier name', () => {
  assert.ok(onName(placeTags(circles, W, H, { leaders: true, measure })) > 0, 'the fixture must collide when the obstacle is left out');
});

test('REQ-1204: an obstacle never removes a tag (every circle still gets one)', () => {
  assert.equal(placeTags(circles, W, H, { leaders: true, measure, avoid: [tierName] }).length, circles.length);
});

test('REQ-1204: ValueMap passes the tier-name boxes to placeTags as its avoid list', async () => {
  const { readFileSync } = await import('node:fs');
  const src = readFileSync(new URL('../src/components/results/ValueMap.jsx', import.meta.url), 'utf8');
  const avoid = /const avoid = \[\.\.\.TIERS\]\.reverse\(\)\.map\(tierName\)\.map\(\(t\) => \[[^\n]*estimateWidth\(t\.n\)[^\n]*\]\);/.exec(src);
  assert.ok(avoid, 'avoid is built from every tier name box');
  const call = /placeTags\([^\n]*\{[^\n]*\bavoid\b[^\n]*\}\)/.exec(src);
  assert.ok(call, 'the placeTags call receives avoid');
  assert.ok(src.indexOf(avoid[0]) < src.indexOf(call[0]), 'avoid is built before the call');
});
