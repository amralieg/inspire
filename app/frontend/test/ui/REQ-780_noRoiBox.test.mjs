// REQ-780 (Amr: "I never asked for an ROI box, remove this"; answered "remove it from the app too": REQ-552 and REQ-611 ROI boxes superseded).
// Runs the real value page render and scans every shipped component for a visible ROI label.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync, mkdtempSync } from 'node:fs';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'r780-'));
const ROI = /\bROI\b|return on investment|expected roi/i;
const walk = (d) => readdirSync(d).flatMap((f) => { const p = path.join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });

async function render(props) {
  const outfile = path.join(dir, 'v.cjs');
  await build({ stdin: { contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as V } from './src/components/ValueBigNumber.jsx';", resolveDir: root, loader: 'js' },
    bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' } });
  const b = createRequire(import.meta.url)(outfile);
  return b.renderToStaticMarkup(b.createElement(b.V, props));
}
const YEARLY = { currency: 'USD', total: { amount: 207889, unit: 'USD' }, projection: { years: [{ year: 1, likely: 83156 }, { year: 2, likely: 145522 }, { year: 3, likely: 207889 }], payback_months: 18, gross_only: false },
  parts: [{ id: 'cost', label: 'Cut cost', amount: 133920, inputs: [{ id: 'orders', label: 'orders', kind: 'count', value: 12400, source: 'data' }] }] };
const ANSWERS = { currency: 'USD', drivers: { cost: { on: true, source: 'data' } }, economics: { build_cost: 120000, run_cost_per_year: 20000 }, plan: { drivers: [{ id: 'cost', label: 'Cut cost' }], economic_factors: [] } };

test('REQ-780 the costed value page renders no ROI box', async () => {
  const html = await render({ yearly: YEARLY, answers: ANSWERS });
  assert.ok(html.includes('data-value-tile="payback"'), 'page really rendered');
  assert.ok(!ROI.test(html), 'ROI text on the value page');
  assert.ok(!/data-value-tile="roi"/.test(html));
});
test('REQ-780 no component ships an ROI label or box', () => {
  const hits = walk(path.join(root, 'src')).filter((p) => /\.(jsx|js)$/.test(p) && !p.includes('/docgen/'))
    .filter((p) => ROI.test(readFileSync(p, 'utf8').replace(/\/\/.*$/gm, '')));
  assert.deepEqual(hits, []);
});
test('REQ-780 the detector catches a planted ROI box and keeps a clean page', () => {
  assert.ok(ROI.test('<div data-value-tile="roi">Expected ROI</div>'));
  assert.ok(!ROI.test('<div data-value-tile="profit">Profit over 3 years</div> heroInk'));
});
