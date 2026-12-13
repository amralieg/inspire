// REQ-812 (wuae5 walk): in a crowded cluster the UC labels never overlap each other or a bubble, and a label that is not beside its bubble has a leader line.
import test from 'node:test';
import assert from 'node:assert/strict';
import { placeTags } from '../src/lib/valueMapTags.js';

const W = 900, H = 380;
const cluster = Array.from({ length: 9 }, (_, i) => ({ no: `AI001UC00${i + 1}`, t: `UC00${i + 1}`, cx: 600 + (i % 3) * 14, cy: 300 + Math.floor(i / 3) * 6, r: 14 }));
const box = (g) => [g.x - (g.t.length * 7.5 + 4) / 2, g.y - 12, g.x + (g.t.length * 7.5 + 4) / 2, g.y + 2];
const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

test('no two labels overlap and no label covers a bubble', () => {
  const tags = placeTags(cluster, W, H);
  assert.equal(tags.length, cluster.length);
  tags.forEach((g, i) => {
    cluster.forEach((c) => assert.ok(!hit(box(g), [c.cx - c.r, c.cy - c.r, c.cx + c.r, c.cy + c.r]), `${g.t} covers a bubble`));
    tags.slice(i + 1).forEach((h) => assert.ok(!hit(box(g), box(h)), `${g.t} overlaps ${h.t}`));
  });
});

test('a label away from its bubble carries a leader line from the bubble edge', () => {
  const tags = placeTags(cluster, W, H);
  const far = tags.filter((g) => g.line);
  assert.ok(far.length > 0, 'a crowded cluster needs leader lines');
  far.forEach((g) => { const c = cluster.find((o) => o.t === g.t); assert.ok(Math.hypot(g.line[0] - c.cx, g.line[1] - c.cy) <= c.r + 0.5); });
  assert.equal(placeTags([cluster[0]], W, H)[0].line, null, 'a lone bubble keeps its label beside it, no line');
});
