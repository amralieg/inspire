// W65b (REQ-806 item 13): the value charts and icons not covered by W65: MacroChart, ValueCharts, ValueTotalsPanel. Colour is never the only signal.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { closeBrowser, openUi, toView, totalsQueryMissing } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';
import { scan, problems } from './a11yAudit.mjs';

test.after(closeBrowser);

const dir = mkdtempSync(path.join(os.tmpdir(), 'w65b-'));
const outfile = path.join(dir, 'b.cjs');
await build({ stdin: { contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server';
  export { default as MacroChart } from './src/components/value/MacroChart.jsx'; export { default as ValueCharts } from './src/components/valueWizard/ValueCharts.jsx';`,
  resolveDir: new URL('../../', import.meta.url).pathname, loader: 'jsx', sourcefile: 'entry.jsx' }, bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' } });
const b = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });
const html = (C, props) => b.renderToStaticMarkup(b.createElement(C, props));

const VERBS = ['AVOID RISK', 'GROW REVENUE', 'REDUCE COST'];
const chartsOf = (verb) => html(b.ValueCharts, { plan: {}, answers: { currency: 'USD' }, yearly: { verb, currency: 'USD', total: { unit: 'USD', amount: 1000 },
  parts: [{ id: 'a', label: 'Fewer returns', amount: 600, verb }, { id: 'b', label: 'Faster picking', amount: 400, verb }] } });

test('W65b ValueCharts: the red/amber/green dot of every number also says its state in text', () => {
  const dots = [...chartsOf('REDUCE COST').matchAll(/<span[^>]*data-rag-dot="(\w+)"[^>]*>(.*?)<\/span>/g)];
  assert.ok(dots.length >= 3);
  for (const [, rag, inner] of dots) assert.match(inner, /sr-only[^>]*>[^<]+/, `the ${rag} dot carries no text`);
});

test('W65b ValueCharts: every lead chart (one per value kind) says in text what it draws, with its numbers', () => {
  for (const verb of VERBS) {
    const out = chartsOf(verb);
    const section = new RegExp(`data-chart-kind="(loss_curve|ramp_curve|cost_waterfall)"[\\s\\S]*?</section>`).exec(out)[0];
    const labels = [...section.matchAll(/aria-label="([^"]*)"/g)].map((m) => m[1]).join(' | ');
    assert.match(labels, /600/, `${verb}: the lead chart names no amount`);
  }
});

test('W65b ValueCharts: the two loss lines differ by more than colour (a dash on one)', () => {
  const out = chartsOf('AVOID RISK');
  const loss = /data-chart-kind="loss_curve"[\s\S]*?<\/section>/.exec(out)[0];
  const paths = [...loss.matchAll(/<path[^>]*data-curve[^>]*>|<path[^>]*aria-label[^>]*>/g)].map((m) => m[0]);
  assert.equal(paths.length, 2);
  assert.notEqual(/stroke-dasharray/.test(paths[0]), /stroke-dasharray/.test(paths[1]));
});

test('W65b MacroChart: the label tells history from forecast in words, with the range', () => {
  const series = { unit: '%', points: [{ period: '2022', value: 2 }, { period: '2023', value: 3 }, { period: '2024', value: 4, forecast: true }] };
  const label = /data-macro-chart="" role="img" aria-label="([^"]*)"/.exec(html(b.MacroChart, { series }))?.[1] || '';
  assert.match(label, /forecast/i);
  assert.match(label, /2%/);
  assert.match(label, /4%/);
});

// ValueTotalsPanel: the bar segments and the by-kind table, scanned for contrast in both themes.
const RUN_VALUE = { totals: [{ currency: 'USD', amount: 12000, calculated: 9000, estimated: 3000 }], n: 2, n_calculated: 1, n_estimated: 1, n_measured: 0, n_none: 0, n_shared: 0,
  by_verb: [{ verb: 'REDUCE COST', currency: 'USD', amount: 8000 }, { verb: 'GROW REVENUE', currency: 'USD', amount: 3000 }, { verb: 'AVOID RISK', currency: 'USD', amount: 1000 }], n_mvps: 2 };
const TOTALS_ALL = { runs: [{ session_id: '42', name: 'Acme', ...RUN_VALUE, run_value: RUN_VALUE }], all: RUN_VALUE, truncated: false, cap: 20 };
const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value', (_req, res) => res.json({ use_cases: {}, run: { at_stake: [], saved: [], mvps_measured: 0 } }));
  app.get('/api/inspire/value/estimates', (_req, res) => res.json({ use_cases: {}, totals: null }));
  app.get('/api/inspire/value/yearly', (_req, res) => res.json({ use_cases: {} }));
  app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
  app.get('/api/inspire/value/answers/history', (_req, res) => res.json({ history: [] }));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(req.query.session_id ? { run: RUN_VALUE, use_cases: {}, run_value: RUN_VALUE } : TOTALS_ALL));
};
for (const theme of ['light', 'dark']) {
  test(`W65b ValueTotalsPanel (${theme}): bar segments and legend have no contrast or name problems`, async () => {
    const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount, init: async (page) => {
      if (theme === 'dark') await page.addInitScript(() => { localStorage.setItem('inspire_theme', 'dark'); document.addEventListener('DOMContentLoaded', () => document.documentElement.classList.add('dark')); });
    } });
    try {
      await ui.page.setViewportSize({ width: 1440, height: 900 });
      await ui.page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor();
      await toView(ui.page, 'Overview');
      const banner = ui.page.locator('[data-value-run-panel]');
      await banner.locator('[data-bar-segment]').first().waitFor({ timeout: 15000 });
      await banner.evaluate((el) => el.setAttribute('data-w65b', ''));
      assert.deepEqual(problems(await scan(ui.page, '[data-w65b]')), []);
    } finally { await ui.close(); }
  });
}
