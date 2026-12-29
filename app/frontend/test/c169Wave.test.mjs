import test from 'node:test';
import assert from 'node:assert/strict';
import { portfolioChartSvg, ucFacts } from '../src/lib/docgen/designs/ucCharts.js';
import { TIERS, TIER_PW, TIER_RADII, tierArc, tierBand, tierOf, tierIndexOf, tierPlot } from '../../shared/useCaseTier.mjs';

const mk = (n, score, amount, tables) => ({ id: `AI001UC${String(n).padStart(3, '0')}`, name: `Case ${n}`, score, feasibility: 3 + (n % 3) * 0.5, tables: Array.from({ length: tables }, (_, i) => `t${i}`), value: amount === null ? null : { amount, currency: 'EUR' } });
const UCS = [mk(1, 4, 100, 1), mk(2, 5.5, 300, 3), mk(3, 7, 600, 6), mk(4, 8.5, 900, 9), mk(5, 6, 450, 2)];
const reach = (pts) => Math.max(...pts.map(([a, b]) => Math.hypot(1 - a, 1 - b)));

test('REQ-1634 (1) the tier radii ascend from the origin in a geometric progression', () => {
  assert.equal(TIER_RADII.length, 3);
  for (let i = 1; i < TIER_RADII.length; i += 1) assert.ok(TIER_RADII[i] > TIER_RADII[i - 1]);
  const q = TIER_RADII[1] / TIER_RADII[0];
  assert.ok(q > 1);
  assert.ok(Math.abs(TIER_RADII[2] / TIER_RADII[1] - q) < 1e-6);
});

test('REQ-1634 (2) the shared bands are arcs centred on the top-right corner, Invest the innermost and Investigate the outermost', () => {
  tierArc(TIER_RADII[1]).forEach(([a, b]) => assert.ok(Math.abs(((1 - a) ** TIER_PW + (1 - b) ** TIER_PW) ** (1 / TIER_PW) - TIER_RADII[1]) < 1e-9));
  const far = TIERS.map((n, i) => reach(tierBand(i)));
  for (let i = 1; i < 4; i += 1) assert.ok(far[i] < far[i - 1], 'each band reaches less far from the top-right corner');
  assert.equal(tierBand(3).some(([a, b]) => a === 1 && b === 1), true, 'Invest holds the top-right corner');
  assert.equal(tierBand(0).some(([a, b]) => a === 0 && b === 0), true, 'Investigate holds the origin');
  assert.equal(tierBand(3).some(([a, b]) => a === 0 && b === 0), false, 'Invest does not reach the origin');
});

test('REQ-1634 (2) the document chart draws the Invest band nearest the top-right corner, darker as it comes in', () => {
  const svg = portfolioChartSvg('matrix', UCS, { w: 560, h: 380 });
  const bands = [...svg.matchAll(/<path data-tier-band="(\d)" d="([^"]+)" fill="[^"]+" fill-opacity="([\d.]+)"/g)].map((m) => ({ i: +m[1], pts: m[2].match(/-?\d+(?:\.\d+)?/g).map(Number), op: +m[3] }));
  assert.equal(bands.length, 4);
  const xy = (b) => b.pts.reduce((o, v, k) => (k % 2 ? o.push([o.pop()[0], v]) : o.push([v]), o), []);
  const ox = Math.max(...bands[0].pts.filter((_, k) => k % 2 === 0)); const oy = Math.min(...bands[0].pts.filter((_, k) => k % 2 === 1));
  const dist = bands.map((b) => Math.max(...xy(b).map(([x, y]) => Math.hypot(x - ox, y - oy))));
  for (let i = 1; i < 4; i += 1) { assert.ok(dist[i] < dist[i - 1], `band ${i} is nearer the top right`); assert.ok(bands[i].op > bands[i - 1].op, `band ${i} is darker`); }
});

test('REQ-1634 (3) tierOf returns the tier of the band a point sits in', () => {
  const facts = UCS.map(ucFacts);
  assert.equal(tierOf(facts[3], facts), 'Invest');
  assert.equal(tierOf(facts[0], facts), 'Investigate');
  TIER_RADII.forEach((r, i) => assert.equal(TIER_RADII.filter((x) => r + 1e-9 >= x).length, i + 1));
  assert.ok(facts.every((f) => tierIndexOf(f, facts) >= 0));
});

test('REQ-1634 (4) the doc chart paints the tier labels after the bubbles, each on a solid backing', () => {
  const svg = portfolioChartSvg('matrix', UCS, { w: 560, h: 380 });
  const lastBubble = svg.lastIndexOf('stroke="#ffffff"');
  const labels = [...svg.matchAll(/<g data-tier-label="(\d)"><rect [^>]*fill="#ffffff"/g)];
  assert.equal(labels.length, 4, 'four tier labels, each with a solid backing');
  labels.forEach((m) => assert.ok(m.index > lastBubble, `tier label ${m[1]} is drawn after every bubble`));
});

test('REQ-1634 (5) a use case at distance 0.3 from the top-right corner is Invest', () => {
  const lo = ucFacts(mk(1, 2, 100, 1)); const hi = ucFacts(mk(2, 9, 1000, 4)); const P = tierPlot([lo, hi]);
  const at = (n0, n1, v0, v1, t) => v0 + ((t - n0) / (n1 - n0)) * (v1 - v0);
  const a = 0.8; const b = 1 - Math.sqrt(0.3 ** 2 - (1 - a) ** 2);
  const score = at(P.nx(lo.score), P.nx(hi.score), lo.score, hi.score, a); const amount = at(P.ny(P.yOf(lo)), P.ny(P.yOf(hi)), 100, 1000, b);
  const f = ucFacts(mk(3, score, amount, 2)); const list = [lo, hi, f];
  assert.ok(Math.abs(Math.hypot(1 - P.nx(f.score), 1 - P.ny(P.yOf(f))) - 0.3) < 1e-6);
  assert.equal(tierOf(f, list), 'Invest');
});
