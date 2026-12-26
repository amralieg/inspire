// REQ-078 (rc.8 walk FAIL): a Review list row whose use case has a route estimate and no measured value shows that estimate,
// not the Discover "Value not measured yet" line beside Calculate. Labels: REQ-024, REQ-096, REQ-489, REQ-631.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'value-estimate-row-'));
const outfile = path.join(dir, 'row.cjs');
await build({
  stdin: {
    contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as UseCaseRow, rowPropsSame } from './src/components/results/UseCaseRow.jsx';",
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const bundle = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });

const WHY = 'Value not measured yet: measure losses caught early.';
const uc = { No: 'N01-U01', Name: 'Catch losses early', value_estimate_text: WHY, value_estimate: JSON.stringify({ status: 'not measured yet', text: WHY }) };
const row = (extra) => bundle.renderToStaticMarkup(bundle.createElement(bundle.UseCaseRow.type || bundle.UseCaseRow, { uc, index: 0, canCalculate: true, ...extra }));
const estimated = { status: 'estimated', app: 'Sales App', currency: 'AED', per_record: 50, baseline: 120, amount: 6000 };

test('a row with an estimated value and no measured value shows the estimate, not "Value not measured yet"', () => {
  const html = row({ estimate: estimated });
  assert.match(html, /Estimated 6,000 AED/);
  assert.doesNotMatch(html, /Value not measured yet/);
});

test('a row with no route answer keeps the recorded reason beside Calculate', () => {
  assert.match(row({ estimate: null }), /Value not measured yet/);
});

test('a row redraws when its estimate arrives', () => {
  assert.equal(bundle.rowPropsSame({ uc, estimate: null }, { uc, estimate: estimated }), false);
});
