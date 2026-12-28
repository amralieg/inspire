import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';

const root = new URL('../../', import.meta.url).pathname;
const req = createRequire(import.meta.url);
async function load(file, name) {
  const r = await build({ stdin: { contents: `export { ${name} } from '${file}';`, resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
    bundle: true, write: false, platform: 'node', format: 'cjs', logLevel: 'silent', jsx: 'automatic', packages: 'external', loader: { '.css': 'empty' } });
  const m = { exports: {} };
  new Function('require', 'module', 'exports', r.outputFiles[0].text)(req, m, m.exports);
  const { createElement } = req('react'); const { renderToStaticMarkup } = req('react-dom/server');
  return (props) => renderToStaticMarkup(createElement(m.exports[name], props));
}
const BANNED = /\b(NPV|CAGR|ROI|IRR|EBITDA|WACC|net present value|discount rate)\b/i;
const YEARLY = { currency: 'USD', total: { amount: 207889, unit: 'USD' }, projection: { years: [{ year: 1, likely: 83156 }, { year: 2, likely: 145522 }, { year: 3, likely: 207889 }], payback_months: 18, gross_only: false },
  parts: [{ id: 'cost', label: 'Cut cost', amount: 133920, inputs: [{ id: 'orders', label: 'orders', kind: 'count', value: 12400, source: 'data' }] }] };
const ANSWERS = { currency: 'USD', drivers: { cost: { on: true, source: 'data' } }, economics: { build_cost: 120000, run_cost_per_year: 20000 }, plan: { drivers: [{ id: 'cost', label: 'Cut cost' }], economic_factors: [] } };
const DEEP = { formula: 'Tickets each year times the minutes saved times the cost of a minute.',
  inputs: [{ name: 'tickets_per_year', value: 12000, source: 'data' }, { name: 'minutes_saved', value: 6, source: 'assumption' }],
  ramp: [0.25, 0.6, 1], cost: 40000, low: 30000, expected: 65000, high: 90000 };
const sentences = (html) => html.replace(/<\/(p|li|div|span|button|summary)>/g, '. ').replace(/<[^>]+>/g, ' ').split(/(?<=[.?!])\s+/).map((s) => s.trim()).filter((s) => s && s !== '.');

test('REQ-1540 the value page at 1440x900 has one big number, three tiles and three year bars, nothing more', async () => {
  const html = (await load('./src/components/ValueBigNumber.jsx', 'default'))({ yearly: YEARLY, answers: ANSWERS });
  assert.equal((html.match(/data-value-big-number=/g) || []).length, 1);
  assert.equal((html.match(/data-value-tile="/g) || []).length, 3);
  assert.equal((html.match(/data-value-year="/g) || []).length, 3);
});

test('REQ-1540 no sentence on the value page runs over 20 words', async () => {
  const pages = [(await load('./src/components/ValueBigNumber.jsx', 'default'))({ yearly: YEARLY, answers: ANSWERS }), (await load('./src/components/ValueBox.jsx', 'DeepValue'))({ deep: DEEP })];
  for (const html of pages) for (const s of sentences(html)) assert.ok(s.split(/\s+/).length <= 20, s);
});

test('REQ-1540 the value page uses none of the banned technical terms', async () => {
  const pages = [(await load('./src/components/ValueBigNumber.jsx', 'default'))({ yearly: YEARLY, answers: ANSWERS }), (await load('./src/components/ValueBox.jsx', 'DeepValue'))({ deep: DEEP })];
  for (const html of pages) assert.doesNotMatch(html.replace(/<[^>]+>/g, ' '), BANNED);
});
