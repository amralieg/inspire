// REQ-824 (REQ-594g): each value kind has an icon, and the chart set follows the use case's own data (kind mix, years); deterministic.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const model = await import('../src/lib/valueModel.js');
const years = (a, b, c) => ({ years: [a, b, c].map((likely, i) => ({ year: i + 1, likely, low: likely / 2, high: likely * 2 })) });
const yearlyOf = (parts, projection) => ({ currency: 'USD', total: { unit: 'USD', amount: parts.reduce((s, p) => s + p.amount, 0) }, parts, projection });
const P = (id, verb, amount) => ({ id, label: id, verb, amount });

test('T-824-01: two use cases with different shapes get different chart sets; the same input gives the same set', () => {
  const a = yearlyOf([P('r', 'AVOID RISK', 1e6), P('t', 'REDUCE COST', 2e5)], years(90, 100, 100));
  const b = yearlyOf([P('g', 'GROW REVENUE', 1e6)], years(20, 60, 100));
  const c = yearlyOf([P('r', 'AVOID RISK', 1e5), P('g', 'GROW REVENUE', 6e5), P('g2', 'GROW REVENUE', 6e5)], years(90, 100, 100));
  const sets = [a, b, c].map((y) => model.chartSetOf({ yearly: y }));
  assert.deepEqual(model.chartSetOf({ yearly: a }), sets[0]);
  assert.equal(new Set(sets.map((s) => s.join())).size, 3, `three shapes, three sets: ${sets.map((s) => s.join('>')).join(' | ')}`);
  assert.equal(sets[2][0], 'ramp_curve', 'the kind with the largest summed amount leads');
  assert.equal(sets[1][0], 'projection_bars', 'a slow ramp leads with the years');
});

test('T-824-02: every value kind draws an icon in its chart title and its bar row', async () => {
  const out = `${root}/node_modules/.cache-w44-vc.cjs`;
  await build({ entryPoints: [`${root}/src/components/valueWizard/ValueCharts.jsx`], bundle: true, platform: 'node', format: 'cjs', outfile: out, loader: { '.js': 'jsx' }, jsx: 'automatic', logLevel: 'silent', external: ['react', 'react-dom'] });
  const require = createRequire(import.meta.url);
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  const ValueCharts = require(out).default;
  const yearly = yearlyOf([P('r', 'AVOID RISK', 3e5), P('g', 'GROW REVENUE', 2e5), P('t', 'REDUCE COST', 1e5)], years(90, 100, 100));
  const html = renderToStaticMarkup(React.createElement(ValueCharts, { plan: { groups: [], drivers: [] }, answers: { currency: 'USD', drivers: {} }, yearly }));
  for (const name of Object.values(model.VERB_ICON)) assert.match(html, new RegExp(`data-kind-icon="${name}"`), `icon ${name}`);
  assert.equal(new Set(Object.values(model.VERB_ICON)).size, 3, 'one distinct icon per kind');
});
