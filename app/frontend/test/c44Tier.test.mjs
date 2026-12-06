// C44 (REQ-813, REQ-813a, REQ-814): one shared tierOf (Invest, Plan, Explore, Investigate) is the wave chart's band; the tier names sit on the left axis, none at the right edge.
import test from 'node:test';
import assert from 'node:assert/strict';
import { portfolioChartSvg, ucFacts, tierColors } from '../src/lib/docgen/designs/ucCharts.js';
import { TIERS, tierOf, tierIndexOf } from '../../shared/useCaseTier.mjs';

const mk = (n, score, amount, tables) => ({ id: `AI001UC${String(n).padStart(3, '0')}`, name: `Case ${n}`, score, feasibility: 3 + (n % 3) * 0.5, tables: Array.from({ length: tables }, (_, i) => `t${i}`), value: amount === null ? null : { amount, currency: 'EUR' } });
const UCS = [mk(1, 4, 100, 1), mk(2, 5.5, 300, 3), mk(3, 7, 600, 6), mk(4, 8.5, 900, 9), mk(5, 6, 450, 2), mk(6, 6.2, 460, 2), mk(7, 6.1, 455, 2), mk(8, 9, 20, 2), mk(9, 4.1, 880, 2)];
const W = 560; const H = 380;
const chart = (ucs) => portfolioChartSvg('matrix', ucs, { w: W, h: H });
const names = (svg) => TIERS.map((n) => { const m = svg.match(new RegExp(`<text x="([\\d.-]+)" y="([\\d.-]+)"[^>]*>${n}</text>`)); return m && { x: +m[1], y: +m[2], anchor: /text-anchor="end"/.test(m[0]) }; });

test('(a) the tiers are named Investigate, Explore, Plan, Invest from the inside out', () => {
  assert.deepEqual(TIERS, ['Investigate', 'Explore', 'Plan', 'Invest']);
});

test('(b) tierOf: the weakest use case is Investigate, the strongest Invest, and a better score never lowers the tier', () => {
  const facts = UCS.map(ucFacts);
  const t = (f) => tierIndexOf(f, facts);
  assert.equal(tierOf(facts[3], facts), 'Invest');
  assert.equal(tierOf(facts[0], facts), 'Investigate');
  const lo = { ...facts[0] }; const hi = { ...facts[0], score: 9 };
  assert.ok(t(hi) >= t(lo));
  assert.equal(new Set(facts.map(t)).size > 1, true, 'the run spreads over several tiers');
  assert.equal(tierOf({ ...facts[0], score: null, priority: null }, facts), null, 'no score: no tier');
});

test('(c) no value anywhere: the tier uses feasibility, the same as the chart', () => {
  const facts = UCS.map((u) => ucFacts({ ...u, value: null }));
  assert.ok(facts.every((f) => ['Investigate', 'Explore', 'Plan', 'Invest'].includes(tierOf(f, facts))));
});

test('(d) the chart paints every bubble in the colour of tierOf', () => {
  for (const ucs of [UCS, UCS.map((u) => ({ ...u, value: null }))]) {
    const facts = ucs.map(ucFacts); const TC = tierColors();
    const fills = [...chart(ucs).matchAll(/<circle cx="[\d.-]+" cy="[\d.-]+" r="([\d.-]+)" fill="([^"]+)" fill-opacity="0.85"/g)].map((m) => m[2]);
    assert.equal(fills.length, ucs.length);
    fills.forEach((fill, i) => assert.equal(fill, TC[TIERS.indexOf(tierOf(facts[i], facts))], `bubble ${i}`));
  }
});

test('(e) the four names are written on the left axis, each in its own band, and none at the right edge', () => {
  const svg = chart(UCS);
  const n = names(svg);
  assert.ok(n.every(Boolean), 'all four names are written');
  for (const m of n) { assert.equal(m.anchor, false, 'no end-anchored name at the right edge'); assert.ok(m.x < W / 3, `name at x=${m.x} is on the left`); }
  const ends = [...svg.matchAll(/<path d="M[^"]*? L([\d.-]+) ([\d.-]+)" fill="none" stroke="[^"]+" stroke-width="1.5" stroke-dasharray/g)].map((m) => +m[2]);
  assert.equal(ends.length, 3);
  const [e1, e2, e3] = ends; // each curve ends on the left axis; e1 lowest on the page (largest y)
  assert.ok(n[0].y > e1 && n[1].y <= e1 && n[1].y > e2 && n[2].y <= e2 && n[2].y > e3 && n[3].y <= e3 + 1 && n[3].y > 0, `names sit between the curve ends ${ends} vs ${n.map((m) => m.y)}`);
  assert.ok(n[0].y > n[1].y && n[1].y > n[2].y && n[2].y > n[3].y);
  for (const old of ['Do now', 'Plan next', 'Park']) assert.ok(!svg.includes(`>${old}</text>`), old);
});

test('(f) a tier name never sits on a bubble or on a use case label', () => {
  const svg = chart(UCS); const n = names(svg);
  const circles = [...svg.matchAll(/<circle cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.-]+)" fill="[^"]+" fill-opacity="0.85"/g)].map((m) => ({ x: +m[1], y: +m[2], r: +m[3] }));
  const labels = [...svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"[^>]*text-anchor="middle"[^>]*>UC\d+<\/text>/g)].map((m) => ({ x: +m[1], y: +m[2] }));
  TIERS.forEach((t, i) => {
    const rc = [n[i].x, n[i].y - 12, t.length * 6.6, 14];
    for (const c of circles) assert.ok(Math.hypot(Math.min(rc[0] + rc[2], Math.max(rc[0], c.x)) - c.x, Math.min(rc[1] + rc[3], Math.max(rc[1], c.y)) - c.y) >= c.r - 1, `${t} touches a bubble`);
    for (const l of labels) assert.ok(l.x + 22 < rc[0] || l.x - 22 > rc[0] + rc[2] || l.y < rc[1] || l.y - 12 > rc[1] + rc[3], `${t} touches ${JSON.stringify(l)}`);
  });
});
