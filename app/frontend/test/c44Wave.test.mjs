// C44 (REQ-812): the use case priority chart is a wave chart: x = Inspire Score, y = value a year, bubble area = tables used, three dashed tier curves, four tiers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { portfolioChartSvg } from '../src/lib/docgen/designs/ucCharts.js';

const mk = (n, score, amount, tables) => ({ id: `AI001UC${String(n).padStart(3, '0')}`, name: `Case ${n}`, score, feasibility: 3 + (n % 3) * 0.5, tables: Array.from({ length: tables }, (_, i) => `t${i}`), value: amount === null ? null : { amount, currency: 'EUR' } });
const UCS = [mk(1, 4, 100, 1), mk(2, 5.5, 300, 3), mk(3, 7, 600, 6), mk(4, 8.5, 900, 9), mk(5, 6, 450, 2), mk(6, 6.2, 460, 2), mk(7, 6.1, 455, 2)];
const parse = (svg) => ({
  circles: [...svg.matchAll(/<circle cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.-]+)" fill="([^"]+)" fill-opacity="0.85"/g)].map((m) => ({ x: +m[1], y: +m[2], r: +m[3], fill: m[4] })).filter((c) => c.r > 5),
  labels: [...svg.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"[^>]*text-anchor="middle"[^>]*>(UC\d+)<\/text>/g)].map((m) => ({ x: +m[1], y: +m[2], t: m[3] })),
});
const chart = (ucs) => portfolioChartSvg('matrix', ucs, { w: 560, h: 380 });

test('(a) three dashed tier curves and four tier names', () => {
  const svg = chart(UCS);
  assert.equal((svg.match(/<path [^>]*stroke-dasharray/g) || []).length, 3);
  for (const n of ['Invest', 'Plan', 'Explore', 'Investigate']) {
    assert.ok(svg.includes(`>${n}</text>`), n);
    const x = +svg.match(new RegExp(`<text x="([\\d.-]+)"[^>]*>${n}</text>`))[1];
    assert.ok(x + n.length * 6.6 <= 560, `${n} is written inside the chart, not clipped at the right edge`);
  }
  assert.ok(svg.includes('>go/inspire Score</text>') && svg.includes('>Value a year</text>') && svg.includes('bubble = tables used'));
});

test('(b) x grows with score, y with value, radius with tables', () => {
  const c = parse(chart(UCS)).circles;
  assert.equal(c.length, UCS.length);
  const by = (k) => UCS.map((u, i) => [u, c[i]]).sort((a, b) => a[0][k] - b[0][k]);
  const s = by('score'); for (let i = 1; i < s.length; i += 1) assert.ok(s[i][1].x >= s[i - 1][1].x);
  const v = UCS.map((u, i) => [u.value.amount, c[i]]).sort((a, b) => a[0] - b[0]); for (let i = 1; i < v.length; i += 1) assert.ok(v[i][1].y <= v[i - 1][1].y);
  const t = UCS.map((u, i) => [u.tables.length, c[i]]).sort((a, b) => a[0] - b[0]); for (let i = 1; i < t.length; i += 1) assert.ok(t[i][0] === t[i - 1][0] || t[i][1].r > t[i - 1][1].r);
});

test('(c) labels are UCyyy, never overlap and stay in the chart', () => {
  const { labels } = parse(chart(UCS));
  assert.equal(labels.length, UCS.length);
  for (const l of labels) { assert.match(l.t, /^UC\d{3}$/); assert.ok(l.x - 22 >= 0 && l.x + 22 <= 560 && l.y - 12 >= 0 && l.y <= 380); }
  for (let i = 0; i < labels.length; i += 1) for (let j = i + 1; j < labels.length; j += 1) assert.ok(Math.abs(labels[i].x - labels[j].x) >= 44 || Math.abs(labels[i].y - labels[j].y) >= 16, `${labels[i].t} overlaps ${labels[j].t}`);
});

test('(d) no value anywhere: y is feasibility; some without value: a "No value yet" strip at the bottom', () => {
  const none = chart(UCS.map((u) => ({ ...u, value: null })));
  assert.ok(none.includes('>Feasibility</text>') && !none.includes('No value yet') && !none.includes('>Value a year</text>'));
  const some = chart([...UCS.slice(0, 4), { ...UCS[4], value: null }]);
  assert.ok(some.includes('No value yet'));
  const c = parse(some).circles; assert.ok(c[4].y > Math.max(...c.slice(0, 4).map((k) => k.y)), 'the no-value bubble is lowest');
});
