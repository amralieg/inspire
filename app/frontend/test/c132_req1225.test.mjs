import test from 'node:test';
import assert from 'node:assert/strict';
import { placeTags, bubbleRadius } from '../src/lib/valueMapTags.js';

// REQ-1225: the value map change (labels on a grid, bubble area by yearly value) keeps the decided behaviour: no label overlaps another, a lone bubble keeps its label and no line, larger value means a larger bubble.
const W = 900, H = 380;
const box = (g) => [g.x - (g.t.length * 7.5 + 4) / 2, g.y - 12, g.x + (g.t.length * 7.5 + 4) / 2, g.y + 2];
const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

test('REQ-1225: a crowded value map places every label without overlap, and a lone bubble keeps its label without a line', () => {
  const cluster = Array.from({ length: 12 }, (_, i) => ({ no: `A${i}`, t: `UC${String(i).padStart(2, '0')}`, cx: 400 + (i % 4) * 10, cy: 200 + Math.floor(i / 4) * 5, r: 12 }));
  const tags = placeTags(cluster, W, H);
  assert.equal(tags.length, cluster.length);
  tags.forEach((g, i) => tags.slice(i + 1).forEach((h) => assert.ok(!hit(box(g), box(h)), `${g.t} overlaps ${h.t}`)));
  assert.equal(placeTags([cluster[0]], W, H)[0].line, null);
  const rs = [1000, 20000, 90000].map((a) => bubbleRadius(a, 90000));
  assert.ok(rs[0] < rs[1] && rs[1] < rs[2]);
});
