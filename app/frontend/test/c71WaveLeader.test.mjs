// REQ-812: every bubble's UCyyy label hangs on a leader line that starts on the bubble's edge and ends at the label.
import test from 'node:test';
import assert from 'node:assert/strict';
import { portfolioChartSvg } from '../src/lib/docgen/designs/ucCharts.js';

const mk = (n, score, amount, tables) => ({ id: `AI001UC${String(n).padStart(3, '0')}`, name: `Case ${n}`, score, feasibility: 3, tables: Array.from({ length: tables }, (_, i) => `t${i}`), value: { amount, currency: 'EUR' } });
const UCS = [mk(1, 4, 100, 1), mk(2, 5.5, 300, 3), mk(3, 7, 600, 6), mk(4, 8.5, 900, 9), mk(5, 6, 450, 2), mk(6, 6.2, 460, 2), mk(7, 6.1, 455, 2)];
const svg = portfolioChartSvg('matrix', UCS, { w: 560, h: 380 });
const circles = [...svg.matchAll(/<circle cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.-]+)"[^>]*fill-opacity="0.85"/g)].map((m) => ({ x: +m[1], y: +m[2], r: +m[3] })).filter((c) => c.r > 5);
const labels = [...svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"[^>]*text-anchor="middle"[^>]*>(UC\d+)<\/text>/g)].map((m) => ({ x: +m[1], y: +m[2], t: m[3] }));
const lines = [...svg.matchAll(/<line x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)"/g)].map((m) => ({ x1: +m[1], y1: +m[2], x2: +m[3], y2: +m[4] }));

test('REQ-812 leader lines: one per bubble, from the bubble edge to its label box', () => {
  assert.equal(circles.length, UCS.length); assert.equal(labels.length, UCS.length);
  const used = new Set();
  circles.forEach((c, i) => {
    const l = labels[i]; // bubbles and labels are emitted in the same order
    const k = lines.findIndex((s, j) => !used.has(j) && Math.abs(Math.hypot(s.x1 - c.x, s.y1 - c.y) - c.r) < 0.8);
    assert.ok(k >= 0, `${l.t}: a leader starts on the bubble edge`);
    used.add(k);
    const s = lines[k];
    assert.ok(s.x2 >= l.x - 22.5 && s.x2 <= l.x + 22.5 && s.y2 >= l.y - 12.5 && s.y2 <= l.y + 4.5, `${l.t}: the leader ends at its label box`);
  });
});
