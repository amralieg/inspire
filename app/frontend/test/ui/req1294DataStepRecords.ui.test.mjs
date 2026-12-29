import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'r1294-')), 'b.cjs');
await build({
  stdin: { contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { StepData } from './src/components/valueWizard/Steps.jsx';", resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const b = createRequire(import.meta.url)(outfile);
const base = { case_noun: 'record', table: 'c.s.t', case_filter: null, drivers: [], economic_factors: [] };
const recordsBox = (plan, answers) => {
  const html = b.renderToStaticMarkup(b.createElement(b.StepData, { plan, answers }));
  return /<p data-records-per-year="[^"]*"[^>]*>(.*?)<\/p>/.exec(html)[1].replace(/<[^>]+>/g, '').trim();
};

test('REQ-1294: the Data step never shows 0 records a year while no group is counted', () => {
  const text = recordsBox({ ...base, groups: [] }, { drivers: {} });
  assert.equal(text, 'Not set records a year');
  assert.doesNotMatch(text, /(^|\s)0(\s|$)/);
});

test('REQ-1294: the Data step shows the counted groups once the plan is in, minus excluded groups', () => {
  const plan = { ...base, groups: [{ g: 'A', records_per_year: 9000 }, { g: 'B', records_per_year: 3000 }] };
  assert.match(recordsBox(plan, { drivers: {}, excluded_groups: [] }), /^12,?000 records a year$/);
  assert.match(recordsBox(plan, { drivers: {}, excluded_groups: ['B'] }), /^9,?000 records a year$/);
});
