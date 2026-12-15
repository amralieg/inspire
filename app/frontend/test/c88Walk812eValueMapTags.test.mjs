// REQ-812 (walk812e): placeTags on the dense real run of walk812d (1280x800 shot, ~50 use cases, 25 of them piled in the low-score corner).
// Bubble centres and radii are read off that screenshot (px) and mapped to chart units; no two tag boxes may intersect and every box stays inside the chart.
import test from 'node:test';
import assert from 'node:assert/strict';
import { placeTags } from '../src/lib/valueMapTags.js';

const W = 900, H = 380, S = 1.09, OX = 253, BASE = 318, BASEPX = 405;
// [id, px x, px y, px radius] from the real run
const PX = [[20, 548, 97, 29], [40, 450, 273, 18], [24, 527, 293, 15], [21, 548, 299, 14], [42, 440, 336, 11], [29, 476, 329, 11], [27, 497, 331, 11], [35, 503, 330, 11], [31, 526, 335, 11],
  [39, 462, 346, 9], [37, 442, 358, 7], [25, 482, 346, 9], [23, 542, 365, 6], [32, 474, 356, 7], [38, 461, 349, 6], [51, 474, 397, 5], [47, 474, 397, 5], [41, 482, 397, 4], [48, 483, 397, 4],
  [46, 503, 397, 4], [43, 522, 397, 4], [45, 544, 397, 4], [44, 544, 397, 4], [11, 750, 276, 18], [10, 753, 300, 15], [16, 904, 303, 14], [18, 763, 329, 11], [17, 810, 345, 9], [12, 735, 359, 7],
  [19, 749, 355, 8], [9, 786, 366, 6], [7, 870, 331, 10], [6, 872, 343, 8], [5, 878, 347, 8], [8, 864, 359, 7], [2, 1031, 247, 20], [15, 1036, 334, 11], [4, 994, 354, 7], [3, 1007, 351, 8],
  [14, 1056, 359, 7], [13, 1117, 341, 10], [52, 1101, 397, 4]];
const circles = PX.map(([n, x, y, r]) => ({ no: `UC${String(n).padStart(3, '0')}`, t: `UC${String(n).padStart(3, '0')}`, cx: (x - OX) / S, cy: BASE - (BASEPX - y) / S, r: r / S }));
const hit = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];

for (const [name, w, h] of [['1440x900 chart', W, H], ['1280x800 chart', W, H], ['narrow phone-like chart', 560, 380]]) {
  test(`dense real run, ${name}: no two tag boxes intersect and every box stays inside the chart`, () => {
    const cs = w === W ? circles : circles.map((c) => ({ ...c, cx: c.cx * w / W, r: c.r * 0.9 }));
    const tags = placeTags(cs, w, h, { leaders: true });
    // the rendered <text> box (bold 12px, as the walk measured it with getBoundingClientRect): ~8.2 px a glyph, 16.5 px high, 13 px above the baseline
    const boxes = tags.map((t) => { const bw = t.t.length * 8.2; return { no: t.no, b: [t.x - bw / 2, t.y - 13, t.x + bw / 2, t.y + 3.5] }; });
    const pairs = [];
    boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => { if (hit(a.b, b.b)) pairs.push(`${a.no}/${b.no}`); }));
    assert.deepEqual(pairs, [], `overlapping tag boxes: ${pairs.join(' ')}`);
    const out = boxes.filter(({ b }) => b[0] < 0 || b[2] > w || b[1] < 0 || b[3] > h).map((o) => o.no);
    assert.deepEqual(out, [], `tag boxes outside the chart: ${out.join(' ')}`);
  });
}
