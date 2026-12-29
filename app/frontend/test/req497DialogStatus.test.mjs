import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'req497-')), 'save.cjs');
await build({
  stdin: { contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as StepSave } from './src/components/valueWizard/StepSave.jsx';",
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const { createElement, renderToStaticMarkup, StepSave } = createRequire(import.meta.url)(outfile);

const render = (calculated) => renderToStaticMarkup(createElement(StepSave, { useCase: 'U', plan: { drivers: [] }, answers: { currency: 'USD' }, yearly: { verb: 'AVOID RISK', total: { unit: 'USD', amount: 6000000 } },
  calculated, saved: false, accepted: false, onAccepted: () => {}, include: {}, onInclude: () => {} })).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

test('REQ-497: the dialog Save step total and summary read Reviewed calculation for a calculated value', () => {
  const text = render(true);
  assert.match(text, /Per year Reviewed calculation/);
  assert.match(text, /\(Reviewed calculation\)/);
  assert.doesNotMatch(text, /Provisional estimate/);
});

test('REQ-497: the dialog Save step total and summary read Provisional estimate for an uncalculated value', () => {
  const text = render(false);
  assert.match(text, /Per year Provisional estimate/);
  assert.match(text, /\(Provisional estimate\)/);
  assert.doesNotMatch(text, /Reviewed calculation/);
});
