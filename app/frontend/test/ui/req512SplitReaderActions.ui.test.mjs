import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing, until } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const DOCS_MADE = 'N01-U03';
const SCORES = { 'N01-U01': '7.4', 'N01-U02': '8.1', 'N01-U03': '5.2', 'N01-U04': '6.0', 'N02-U01': '9.0', 'N02-U02': '4.5' };
const SCORED = { ...REVIEW_RESULTS, domains: REVIEW_RESULTS.domains.map((d) => ({ ...d, use_cases: d.use_cases.map((u) => ({ ...u, inspire_score: SCORES[u.No] })) })) };
const entry = (status, verb, amount) => (status === 'none' ? { status, verb: null, amount: null, currency: null } : { status, verb, amount, currency: 'USD' });
const TOTALS = {
  run: { totals: [{ currency: 'USD', amount: 6700000, calculated: 3200000, estimated: 3500000 }], n: 6, n_calculated: 1, n_estimated: 2, n_none: 3,
    by_verb: [{ currency: 'USD', verb: 'AVOID RISK', amount: 3200000 }, { currency: 'USD', verb: 'GROW REVENUE', amount: 2400000 }, { currency: 'USD', verb: 'REDUCE COST', amount: 1100000 }] },
  use_cases: { 'N01-U01': entry('calculated', 'AVOID RISK', 3200000), 'N01-U02': entry('estimated', 'GROW REVENUE', 2400000),
    'N01-U03': entry('estimated', 'REDUCE COST', 1100000), 'N01-U04': entry('none'), 'N02-U01': entry('none'), 'N02-U02': entry('none') },
};

function mount(app) {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value', (_req, res) => res.json({ use_cases: {}, run: { at_stake: [], saved: [], mvps_measured: 0 } }));
  app.get('/api/inspire/value/estimates', (_req, res) => res.json({ use_cases: {}, totals: null }));
  app.get('/api/inspire/value/yearly', (_req, res) => res.json({ use_cases: {} }));
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(TOTALS));
  app.get('/api/inspire/value/answers/history', (_req, res) => res.json({ history: [] }));
}
const renameRoute = (posted) => async (page) => {
  await page.route('**/api/inspire/usecase-name', async (route) => {
    posted.push(JSON.parse(route.request().postData() || '{}'));
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, name: posted.at(-1).name }) });
  });
  // R3 field (mocked here): GET /api/inspire/usecases carries docs_generated_at for the use cases that have generated docs.
  await page.route(/\/api\/inspire\/usecases\?/, async (route) => {
    const response = await route.fetch();
    const body = await response.json().catch(() => ({}));
    const rows = (body.usecases || []).filter((r) => String(r.id) !== DOCS_MADE);
    rows.push({ ...((body.usecases || []).find((r) => String(r.id) === DOCS_MADE) || { id: DOCS_MADE, session_id: 42, use_case: 'Segment shoppers', Name: 'Segment shoppers' }),
      docs_generated_at: '2026-11-23T10:00:00Z' });
    await route.fulfill({ response, json: { ...body, usecases: rows } });
  });
};

async function openReview({ width = 1440, height = 900, posted = [] } = {}) {
  const ui = await openUi('results', { ...REVIEW_STATE, results: SCORED }, '', { mount, init: renameRoute(posted) });
  await ui.page.setViewportSize({ width, height });
  const list = ui.page.getByRole('region', { name: 'Use case list' });
  await list.locator('[data-use-case-row]').first().waitFor({ timeout: 15000 });
  const row = (no) => list.locator(`[data-use-case-row][data-use-case-no="${no}"]`);
  return { ui, page: ui.page, list, row, posted };
}

for (const width of [1440, 1280]) {
  test(`REQ-512 split reader at ${width}px: with the reader open, every list row still shows Build MVP, Strategy Docs and its value action, and they work`, async () => {
    const { ui, page, list, row } = await openReview({ width });
    try {
      await row('N01-U02').locator('[data-row-name]').click();
      const reader = page.locator('[data-review-reader]');
      await reader.waitFor({ timeout: 10000 });
      const edge = await page.evaluate(() => ({ rows: Math.max(...[...document.querySelectorAll('[data-use-case-row]')].map((r) => r.getBoundingClientRect().right)), reader: document.querySelector('[data-review-reader]').getBoundingClientRect().left }));
      assert.ok(edge.rows <= edge.reader + 1, `the rows end at ${edge.rows}px, left of the reader at ${edge.reader}px`);
      assert.ok(await list.isVisible(), 'the list stays beside the reader');
      const rows = await list.locator('[data-use-case-row]').count();
      assert.equal(rows, 6);
      for (let i = 0; i < rows; i += 1) {
        const r = list.locator('[data-use-case-row]').nth(i);
        const no = await r.getAttribute('data-use-case-no');
        assert.ok(await r.getByRole('button', { name: /^(Build MVP|Rebuild MVP|Open MVP|Building…)$/ }).isVisible(), `${no}: Build MVP is on the row`);
        assert.ok(await r.getByRole('button', { name: /Strategy Docs$/ }).isVisible(), `${no}: Strategy Docs is on the row`);
        assert.ok(await r.locator('[data-value-box]').first().isVisible(), `${no}: the value box is on the row`);
      }
      const calc = row('N01-U04').locator('[data-value-calculate]');
      assert.ok(await calc.isVisible(), 'the empty value is the Calculate value action');
      assert.match(await calc.innerText(), /Calculate value/i);
      await calc.click();
      await page.getByRole('dialog', { name: /^Calculating Value at Stake for / }).waitFor({ timeout: 10000 });
      await page.keyboard.press('Escape');
      await row('N02-U01').getByRole('button', { name: /^Build MVP$/ }).click();
      await page.getByRole('dialog', { name: /^Start Use Case MVP with Genie/ }).waitFor({ timeout: 10000 });
      assert.deepEqual(ui.pageErrors, []);
    } finally { await ui.close(); }
  });
}
