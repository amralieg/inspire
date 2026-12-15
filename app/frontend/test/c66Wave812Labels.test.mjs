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

// REQ-812 (walkN): size is the yearly value, every bubble has a leader, ticks never stack, and a clipped "Build first" cannot happen.
import { bubbleRadius, hitRadius, axisTicks } from '../src/lib/valueMapTags.js';
import { tierPlot } from '../../shared/useCaseTier.mjs';

test('bubble radius grows with the yearly value, not the feasibility', () => {
  const amounts = [9600, 20000, 31000, 54000];
  const rs = amounts.map((a) => bubbleRadius(a, 54000));
  rs.slice(1).forEach((r, i) => assert.ok(r > rs[i], `r(${amounts[i + 1]}) must exceed r(${amounts[i]})`));
  assert.ok(bubbleRadius(null, 54000) <= rs[0], 'no value is the smallest bubble');
});

test('bubble AREA is proportional to yearly value (REQ-812, no radius offset) and the hit target stays 24 px', () => {
  const [v1, v2] = [2200, 90100];
  const r1 = bubbleRadius(v1, v2), r2 = bubbleRadius(v2, v2);
  assert.ok(Math.abs((r1 / r2) ** 2 / (v1 / v2) - 1) < 0.02, `area ratio ${(r1 / r2) ** 2} vs ${v1 / v2}`);
  assert.ok(hitRadius(r1) >= 12 && hitRadius(r2) >= 12, 'hit circle radius >= 12 (24 px)');
});

test('leaders mode: every bubble, even a lone one, has its label on a leader line and labels stay clear', () => {
  const lone = placeTags([cluster[0]], W, H, { leaders: true });
  assert.ok(lone[0].line, 'a lone bubble still has a leader');
  const tags = placeTags(cluster, W, H, { leaders: true });
  assert.equal(tags.filter((g) => g.line).length, cluster.length);
  tags.forEach((g, i) => tags.slice(i + 1).forEach((h) => assert.ok(!hit(box(g), box(h)), `${g.t} overlaps ${h.t}`)));
});

test('x-axis ticks of a narrow score range do not stack or sit under 40px apart', () => {
  const facts = [7.2, 8.1, 8.8, 9.4].map((score, i) => ({ score, feasibility: 5, amount: 1000 * (i + 1) }));
  const plot = tierPlot(facts);
  const ticks = axisTicks(plot, 792);
  assert.ok(ticks.length >= 2);
  ticks.slice(1).forEach((t, i) => assert.ok(Math.abs(plot.nx(t) - plot.nx(ticks[i])) * 792 >= 39, `ticks ${ticks[i]} and ${t} are too close`));
  ticks.forEach((t) => assert.ok(plot.nx(t) >= -0.001 && plot.nx(t) <= 1.001));
});

// REQ-812 (fix812b): serverless runners render the bold 12px tag ~8.8 px per character; labels placed with a narrower width touched there.
test('labels stay apart when the font is as wide as 9 px per character', () => {
  const wide = (g) => [g.x - (g.t.length * 9 + 2) / 2, g.y - 12, g.x + (g.t.length * 9 + 2) / 2, g.y + 2];
  const tags = placeTags(cluster, W, H, { leaders: true });
  tags.forEach((g, i) => tags.slice(i + 1).forEach((h) => assert.ok(!hit(wide(g), wide(h)), `${g.t} overlaps ${h.t} at 9 px per character`)));
});

// REQ-812 (fix812d): the width the browser measured wins over the constant, so a runner whose fallback sans is wider than 9.2 px per character still gets apart labels.
test('labels placed with a measured width of 12 px per character stay apart at that width', () => {
  const circles = cluster.map((c) => ({ ...c, w: c.t.length * 12 }));
  const wide = (g) => [g.x - (g.t.length * 12) / 2, g.y - 12, g.x + (g.t.length * 12) / 2, g.y + 2];
  const tags = placeTags(circles, W, H, { leaders: true });
  tags.forEach((g, i) => tags.slice(i + 1).forEach((h) => assert.ok(!hit(wide(g), wide(h)), `${g.t} overlaps ${h.t} at 12 px per character`)));
});

// REQ-812 (fix812e, live R04 walk): the browser draws a 12px bold label in a box about 16.5 px tall (ascent 13 + descent 3.5 above and below the baseline);
// tags spaced for a 14 px box touched on the installed App in a dense cluster.
test('labels stay apart at the drawn text height of 16.5 px in a 30-bubble cluster', () => {
  const dense = Array.from({ length: 30 }, (_, i) => ({ no: `UC${i}`, t: `UC${String(i + 1).padStart(3, '0')}`, cx: 200 + (i % 6) * 9, cy: 180 + Math.floor(i / 6) * 8 + (i % 3) * 5, r: 12 + (i % 4) * 4 }));
  const drawn = (g, w) => [g.x - w / 2, g.y - 13, g.x + w / 2, g.y + 3.5];
  const tags = placeTags(dense.map((c) => ({ ...c, w: 44 })), W, H, { leaders: true });
  tags.forEach((g, i) => tags.slice(i + 1).forEach((h) => assert.ok(!hit(drawn(g, 44), drawn(h, 44)), `${g.t} touches ${h.t}`)));
});
