// REQ-1123: value-map tag labels are placed using the label's measured width in its real font, so a wide font or a long id never overlaps a neighbour or a bubble.
import test from 'node:test';
import assert from 'node:assert/strict';
import { placeTags, estimateWidth } from '../../src/lib/valueMapTags.js';

const W = 900, H = 380;
const cluster = Array.from({ length: 12 }, (_, i) => ({ no: `AI001UC0${10 + i}`, t: `UC0${10 + i}`, cx: 600 + (i % 4) * 16, cy: 300 + Math.floor(i / 4) * 8, r: 14 }));
const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const boxOf = (g, measure) => [g.x - (measure(g.t) + 4) / 2, g.y - 12, g.x + (measure(g.t) + 4) / 2, g.y + 2];
const clash = (tags, measure) => {
  let n = 0;
  tags.forEach((g, i) => {
    cluster.forEach((c) => { if (hit(boxOf(g, measure), [c.cx - c.r, c.cy - c.r, c.cx + c.r, c.cy + c.r])) n++; });
    tags.slice(i + 1).forEach((h) => { if (hit(boxOf(g, measure), boxOf(h, measure))) n++; });
  });
  return n;
};

test('REQ-1123: with the measured (wide) font width no label overlaps a label or a bubble', () => {
  const wide = (t) => t.length * 11.5;
  assert.equal(clash(placeTags(cluster, W, H, { leaders: true, measure: wide }), wide), 0);
});

test('REQ-1123: the measure callback is what sizes the label (a 7.5 px estimate placement overlaps once the font is wider)', () => {
  const wide = (t) => t.length * 11.5;
  assert.ok(clash(placeTags(cluster, W, H, { leaders: true, measure: estimateWidth }), wide) > 0, 'estimate-sized placement must clash in a wider font, proving measure matters');
});

test('REQ-1123: a measured label wider than the plot edge margin stays inside the plot', () => {
  const wide = (t) => t.length * 11.5;
  const edge = [{ no: 'AI001UC999', t: 'UC999', cx: W - 6, cy: 20, r: 12 }];
  const [g] = placeTags(edge, W, H, { leaders: true, measure: wide });
  const b = boxOf(g, wide);
  assert.ok(b[0] >= 0 && b[2] <= W && b[1] >= 0 && b[3] <= H, `label box ${b} leaves the plot`);
});
