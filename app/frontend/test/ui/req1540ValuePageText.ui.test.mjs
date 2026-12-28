import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { closeBrowser, goToStep, openUi, totalsQueryMissing } from './uiSupport.mjs';

test.after(closeBrowser);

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

const ID = 'N01-U01';
const PAGE_YEARLY = { ...YEARLY, verb: 'REDUCE COST', period: 'Per Year', calculated: true, version: 3, stale: false, saved_by: 'sara@example.com', saved_at: '2026-11-20T10:42:00Z' };
const PAGE_ANSWERS = { ...ANSWERS, shape: 2, attribution_pct: 100, calculated: true };

test('REQ-1540 the real value page at 1440x900 renders only the wireframe blocks, no sentence over 20 words, no banned term', async () => {
  const ui = await openUi('wizard', { me: { userName: ['owner', 'example.com'].join('@'), displayName: 'Owner' } }, '', { mount: (app) => {
    app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({ run: { totals: [], n: 1, n_calculated: 1, n_estimated: 0, n_none: 0, n_measured: 0, by_verb: [] }, use_cases: { [ID]: { status: 'calculated', verb: 'REDUCE COST', amount: 207889, currency: 'USD' } } }));
    app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: { [ID]: { version: 3, answers: PAGE_ANSWERS, yearly: PAGE_YEARLY, saved_at: '2026-11-20T10:42:00Z', saved_by: 'sara@example.com', stale: false } } }));
  } });
  try {
    const { page } = ui;
    await page.setViewportSize({ width: 1440, height: 900 });
    await goToStep(page, 'Review & build');
    const root = page.locator('[data-mvp-value]');
    await root.waitFor({ timeout: 15000 });
    await root.locator('[data-value-big-number]').waitFor({ timeout: 15000 });
    const shape = await root.evaluate((el) => {
      const kind = (n) => (n.matches('h3') ? 'title' : n.querySelector('[data-value-box]') ? 'value box' : n.matches('[data-value-big]') ? 'big' : n.tagName.toLowerCase());
      const bigKind = (n) => (n.querySelector('[data-value-big-number]') ? 'big number' : n.querySelector('[data-value-tile]') ? 'tiles' : n.matches('[data-value-years]') ? 'year bars' : n.querySelector('button[aria-expanded]') ? 'how' : n.tagName.toLowerCase());
      const big = el.querySelector('[data-value-big]');
      return { page: [...el.children].map(kind), big: [...big.children].map(bigKind), tiles: big.querySelectorAll('[data-value-tile]').length, years: big.querySelectorAll('[data-value-year]').length, bars: big.querySelectorAll('[data-value-big-number]').length,
        text: el.innerText, overflow: document.documentElement.scrollWidth > document.documentElement.clientWidth };
    });
    assert.deepEqual(shape.page, ['title', 'value box', 'big'], 'the page has only the title, the value box and the big-number block');
    assert.deepEqual(shape.big, ['big number', 'tiles', 'year bars', 'how'], 'the big-number block has only the wireframe blocks, in order');
    assert.deepEqual([shape.bars, shape.tiles, shape.years], [1, 3, 3]);
    assert.equal(shape.overflow, false, 'nothing runs past 1440 wide');
    for (const sentence of shape.text.split(/(?<=[.?!])\s+|\n+/).map((x) => x.trim()).filter(Boolean)) assert.ok(sentence.split(/\s+/).length <= 20, sentence);
    assert.doesNotMatch(shape.text, BANNED);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
