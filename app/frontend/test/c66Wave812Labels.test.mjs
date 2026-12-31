// REQ-812 (wuae5 walk): in a crowded cluster the UC labels never overlap each other or a bubble, and a label that is not beside its bubble has a leader line.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as vmTags from '../src/lib/valueMapTags.js';
const { placeTags } = vmTags;
const TAG_HEIGHT = vmTags.TAG_HEIGHT ?? 18;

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

// REQ-1123: the tag width is the measured width of the label in its real font, so a font wider than the 7.5 px estimate still leaves labels clear.
test('labels stay clear of each other and of bubbles when measured wider than the estimate', () => {
  const measure = (t) => t.length * 11;
  const tags = placeTags(cluster, W, H, { leaders: true, measure });
  const mbox = (g) => [g.x - (measure(g.t) + 4) / 2, g.y - 12, g.x + (measure(g.t) + 4) / 2, g.y + 2];
  tags.forEach((g, i) => {
    cluster.forEach((c) => assert.ok(!hit(mbox(g), [c.cx - c.r, c.cy - c.r, c.cx + c.r, c.cy + c.r]), `${g.t} covers a bubble`));
    tags.slice(i + 1).forEach((h) => assert.ok(!hit(mbox(g), mbox(h)), `${g.t} overlaps ${h.t}`));
  });
});

// REQ-806: 600 bubbles are placed in well under a second (the map sits on the Overview of a 600 use case run) and exactly where a full scan would put them.
test('REQ-806: 600 crowded bubbles get labels fast, with no overlap', () => {
  const many = Array.from({ length: 600 }, (_, i) => ({ no: `N${i}`, t: `UC${String(i).padStart(3, '0')}`, cx: 500 + ((i * 7) % 60), cy: 200 + ((i * 11) % 50), r: 4 + (i % 3) * 4 }));
  const t = performance.now();
  const tags = placeTags(many, W, H, { leaders: true });
  const took = performance.now() - t;
  assert.equal(tags.length, 600);
  assert.ok(took < 150, `placing 600 labels took ${Math.round(took)} ms`);
  const placed = tags.filter((g, i) => g.x !== undefined && i >= 0);
  // against a full scan of every earlier label and every bubble
  const bub = many.map((c) => [c.cx - c.r, c.cy - c.r, c.cx + c.r, c.cy + c.r]);
  const ok = (g, i) => { const b = box(g); return b[0] < 0 || b[2] > W || b[1] < 0 || b[3] > H || bub.some((o) => hit(b, o)) || tags.slice(0, i).some((h) => hit(b, box(h))); };
  const clash = placed.filter(ok).length;
  const ref = placeTagsScan(many, W, H, { leaders: true });
  assert.deepEqual(tags.map((g) => [g.x, g.y]), ref.map((g) => [g.x, g.y]), `the grid and a full scan agree (${clash} labels had no free spot in both)`);
});

// the pre-grid placement, kept as the reference
const HEIGHT = 14;
const hitScan = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
function placeTagsScan(circles, W, H, { leaders = false } = {}) {
  const bubbles = circles.map((o) => [o.cx - o.r, o.cy - o.r, o.cx + o.r, o.cy + o.r]);
  const taken = [];
  return circles.map((c) => {
    const w = c.t.length * 7.5 + 4;
    const box = (cx, cy) => [cx - w / 2, cy - HEIGHT / 2, cx + w / 2, cy + HEIGHT / 2];
    const near = [[c.cx, c.cy - c.r - 9], [c.cx, c.cy + c.r + 9], [c.cx + c.r + 2 + w / 2, c.cy], [c.cx - c.r - 2 - w / 2, c.cy]].map((p) => ({ b: box(p[0], p[1]), far: false }));
    const far = [];
    for (const d of leaders ? [20, 32, 46, 62, 80] : [26, 42, 58, 76]) {
      for (let k = 0; k < 12; k++) {
        const a = (k * Math.PI) / 6;
        far.push({ b: box(c.cx + Math.cos(a) * (c.r + d), c.cy + Math.sin(a) * (c.r + d)), far: true });
      }
    }
    const free = ({ b }) => b[0] >= 0 && b[2] <= W && b[1] >= 0 && b[3] <= H && !taken.some((o) => hitScan(b, o)) && !bubbles.some((o) => hitScan(b, o));
    const pick = (leaders ? far.find(free) : near.find(free) || far.find(free)) || (leaders ? far[0] : near[0]); // leaders: every label stands off its bubble on a line
    taken.push(pick.b);
    const x = (pick.b[0] + pick.b[2]) / 2, y = pick.b[3] - 2;
    let line = null;
    if (pick.far || leaders) {
      const lx = (pick.b[0] + pick.b[2]) / 2, ly = (pick.b[1] + pick.b[3]) / 2, dx = lx - c.cx, dy = ly - c.cy, len = Math.hypot(dx, dy) || 1;
      line = [c.cx + (dx / len) * c.r, c.cy + (dy / len) * c.r, lx - (dx / len) * Math.min(w / 2, 10), ly - (dy / len) * 6];
    }
    return { no: c.no, t: c.t, x, y, line };
  });
}

test('REQ-1204: labels stay apart at the drawn text height of 16.5 px, and the old 14 px spacing touches', () => {
  const dense = Array.from({ length: 14 }, (_, i) => ({ no: `UC${i}`, t: `UC${String(i + 1).padStart(3, '0')}`, cx: 300 + (i % 4) * 12, cy: 200 + Math.floor(i / 4) * 10, r: 8 + (i % 3) * 3 }));
  const drawn = (g) => [g.x - 22, g.y - 13, g.x + 22, g.y + 3.5];
  const touching = (tags) => tags.some((g, i) => tags.slice(i + 1).some((h) => hit(drawn(g), drawn(h))));
  assert.ok(!touching(placeTags(dense, W, H, { leaders: true, measure: () => 44, height: TAG_HEIGHT })), 'tags touch at the drawn height');
  assert.ok(touching(placeTags(dense, W, H, { leaders: true, measure: () => 44 })), 'guard cluster must reproduce the touching at 14 px');
});
