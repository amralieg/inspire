// REQ-594g (pin): changing a value input changes what the chart draws (bar width and number), and the moving marks animate with a CSS transition.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const years = (a, b, c) => ({ years: [a, b, c].map((likely, i) => ({ year: i + 1, likely, low: likely / 2, high: likely * 2 })) });
const P = (id, verb, amount) => ({ id, label: id, verb, amount });
const yearlyOf = (parts) => ({ currency: 'USD', total: { unit: 'USD', amount: parts.reduce((s, p) => s + p.amount, 0) }, parts, projection: years(90, 100, 100) });

async function render(yearly) {
  const out = `${root}/node_modules/.cache-r594g-vc.cjs`;
  await build({ entryPoints: [`${root}/src/components/valueWizard/ValueCharts.jsx`], bundle: true, platform: 'node', format: 'cjs', outfile: out, loader: { '.js': 'jsx' }, jsx: 'automatic', logLevel: 'silent', external: ['react', 'react-dom'] });
  const require = createRequire(import.meta.url);
  const React = require('react');
  const { renderToStaticMarkup } = require('react-dom/server');
  return renderToStaticMarkup(React.createElement(require(out).default, { plan: { groups: [], drivers: [] }, answers: { currency: 'USD', drivers: {} }, yearly }));
}

const widthOf = (html, id) => html.match(new RegExp(`data-chart-bar="${id}".*?width:([0-9.]+)%`))?.[1];

test('T-594-g-04: changing one input moves its bar and its number; the other bar stays', async () => {
  const before = await render(yearlyOf([P('r', 'AVOID RISK', 3e5), P('g', 'GROW REVENUE', 2e5), P('t', 'REDUCE COST', 1e5)]));
  const after = await render(yearlyOf([P('r', 'AVOID RISK', 3e5), P('g', 'GROW REVENUE', 2e5), P('t', 'REDUCE COST', 2.5e5)]));
  assert.ok(widthOf(before, 't') && widthOf(after, 't'), 'the bar for t draws a width');
  assert.notEqual(widthOf(before, 't'), widthOf(after, 't'), 'the changed input moves its bar');
  assert.equal(widthOf(before, 'r'), widthOf(after, 'r'), 'an unchanged input keeps its bar');
  assert.notEqual(before, after);
});

test('T-594-g-05: the moving bar animates with a CSS transition, not a jump', async () => {
  const html = await render(yearlyOf([P('r', 'AVOID RISK', 3e5), P('t', 'REDUCE COST', 1e5)]));
  assert.match(html, /data-chart-bar="t".*?transition:all 300ms ease;width:/);
});
