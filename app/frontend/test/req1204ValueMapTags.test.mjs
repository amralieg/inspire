import test from 'node:test';
import assert from 'node:assert/strict';
import { placeTags, estimateWidth } from '../src/lib/valueMapTags.js';

const W = 900, H = 380;
const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const textBox = (g, measure) => [g.x - (measure(g.t) + 4) / 2, g.y - 12, g.x + (measure(g.t) + 4) / 2, g.y + 2];

const one = [{ no: 'AI001UC001', t: 'UC001', cx: 40, cy: 170, r: 6 }];
const name = [[44, 187, 64, 205]];
test('REQ-1204: a tag never lands on a reserved box such as a tier name on the left axis', () => {
  const [g] = placeTags(one, W, H, { leaders: true, reserved: name });
  assert.ok(!hit(textBox(g, estimateWidth), name[0]), 'tag overlaps the tier name');
});

test('REQ-1204: must-fail: without the reserved box the same bubble gets a tag on the tier name', () => {
  const [g] = placeTags(one, W, H, { leaders: true });
  assert.ok(hit(textBox(g, estimateWidth), name[0]), 'planted: unreserved placement must clash, proving the option matters');
});
