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

// REQ-812 (fixmerge8): a label's real ink box is wider than the 7.5 px per char model on a machine whose bold font is wider, so tags keep 1.5 px apart in the model.
test('crowded labels keep a gap, so a wider font than the model still leaves no two tag boxes touching', () => {
  const crowd = Array.from({ length: 42 }, (_, i) => ({ no: `N${i}`, t: `UC${String(i + 1).padStart(2, '0')}`, cx: 520 + (i % 7) * 22, cy: 60 + Math.floor(i / 7) * 18, r: 6 + (i % 5) * 3 }));
  const tags = placeTags(crowd, W, H, { leaders: true });
  const grown = (g) => { const b = box(g); return [b[0] - 1.5, b[1] - 1.5, b[2] + 1.5, b[3] + 1.5]; };
  tags.forEach((g, i) => tags.slice(i + 1).forEach((h) => assert.ok(!hit(grown(g), grown(h)), `${g.t} touches ${h.t}`)));
});

// REQ-806 (fixmerge8): a 600 use case Review places every tag in well under a second; the fix812d search scanned every box per spot (650 ms and up here, 240 ms indexed).
test('600 crowded bubbles get their tags in under 450 ms (best of three)', () => {
  let seed = 5;
  const rnd = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
  const many = Array.from({ length: 600 }, (_, i) => ({ no: `N${i}`, t: `UC${String(i + 1).padStart(3, '0')}`, cx: 84 + rnd() * 700, cy: 24 + rnd() * 280, r: 4 + rnd() * 22 }));
  const best = Math.min(...[1, 2, 3].map(() => { const t0 = performance.now(); placeTags(many, W, H, { leaders: true }); return performance.now() - t0; }));
  assert.ok(best < 450, `600 tags took ${Math.round(best)} ms`);
});
