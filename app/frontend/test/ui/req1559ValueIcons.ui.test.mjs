import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const YEARLY = { currency: 'USD', total: { amount: 207889, unit: 'USD' }, projection: { years: [{ year: 1, likely: 83156 }, { year: 2, likely: 145522 }, { year: 3, likely: 207889 }], payback_months: 18, gross_only: false },
  parts: [{ id: 'cost', label: 'Cut cost', amount: 133920, inputs: [{ id: 'orders', label: 'orders', kind: 'count', value: 12400, source: 'data' }] }] };
const ANSWERS = { currency: 'USD', drivers: { cost: { on: true, source: 'data' } }, economics: { build_cost: 120000, run_cost_per_year: 20000 }, plan: { drivers: [{ id: 'cost', label: 'Cut cost' }], economic_factors: [] } };

test('REQ-1559 the big number and every year row carry an app (lucide) icon, like the tiles', async () => {
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'r1559i-')), 'v.cjs');
  await build({ stdin: { contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as V } from './src/components/ValueBigNumber.jsx';", resolveDir: frontend, loader: 'jsx' }, jsx: 'automatic', bundle: true, platform: 'node', format: 'cjs', outfile: out, logLevel: 'silent' });
  const b = createRequire(import.meta.url)(out);
  const html = b.renderToStaticMarkup(b.createElement(b.V, { yearly: YEARLY, answers: ANSWERS }));
  const icons = (s) => (s.match(/<svg[^>]*lucide/g) || []).length;
  const big = html.match(/<div data-value-big-head[\s\S]*?<\/p><\/div>/)[0];
  assert.equal(icons(big), 1, 'the big number has an icon');
  const years = [...html.matchAll(/<li data-value-year="\d"[\s\S]*?<\/li>/g)].map((m) => m[0]);
  assert.equal(years.length, 3);
  years.forEach((y) => assert.equal(icons(y), 1, 'a year row has an icon'));
});
