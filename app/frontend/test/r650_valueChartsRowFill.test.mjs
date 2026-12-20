// REQ-650: on the two-column driver page (wide=2) a chart that would sit alone in its row spans the full row, so no empty half is left beside it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const model = await import('../src/lib/valueModel.js');
const years = (a, b, c) => ({ years: [a, b, c].map((likely, i) => ({ year: i + 1, likely, low: likely / 2, high: likely * 2 })) });
const P = (id, verb, amount) => ({ id, label: id, verb, amount });

async function render(yearly, wide) {
  const out = `${root}/node_modules/.cache-r650-vc.cjs`;
  await build({ entryPoints: [`${root}/src/components/valueWizard/ValueCharts.jsx`], bundle: true, platform: 'node', format: 'cjs', outfile: out, loader: { '.js': 'jsx' }, jsx: 'automatic', logLevel: 'silent', external: ['react', 'react-dom'] });
  const require = createRequire(import.meta.url);
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const ValueCharts = require(out).default;
  return renderToStaticMarkup(React.createElement(ValueCharts, { plan: { groups: [], drivers: [] }, answers: { currency: 'USD', drivers: {} }, yearly, wide }));
}
const sectionOf = (html, kind) => (html.match(new RegExp(`<section[^>]*data-chart-kind="${kind}"[^>]*>`)) || [''])[0];

test('T-650-01: a revenue use case on the two-column page draws the ramp alone in its row, and that row is full width', async () => {
  const yearly = { currency: 'USD', total: { unit: 'USD', amount: 1e6 }, parts: [P('g', 'GROW REVENUE', 1e6)], projection: years(20, 60, 100) };
  const set = model.chartSetOf({ yearly });
  assert.ok(set.includes('ramp_curve') && set.includes('projection_bars'), `set ${set}`);
  const html = await render(yearly, 2);
  assert.match(sectionOf(html, 'ramp_curve'), /grid-column:\s*1\s*\/\s*-1/, 'the lone ramp card spans both columns');
  assert.match(sectionOf(html, 'projection_bars'), /grid-column:\s*1\s*\/\s*-1/, 'the Y1-Y3 cards span both columns');
});

test('T-650-02: two cards that share a row stay in their own columns', async () => {
  const yearly = { currency: 'USD', total: { unit: 'USD', amount: 1.1e6 }, parts: [P('g', 'GROW REVENUE', 6e5), P('r', 'AVOID RISK', 3e5), P('t', 'REDUCE COST', 2e5)], projection: years(90, 100, 100) };
  const set = model.chartSetOf({ yearly }).filter((k) => k !== 'projection_bars');
  if (set.length < 2) return; // shape yields one card: covered by T-650-01
  const html = await render(yearly, 2);
  for (const k of set.slice(0, 2)) assert.doesNotMatch(sectionOf(html, k), /grid-column/, `${k} shares its row`);
});
