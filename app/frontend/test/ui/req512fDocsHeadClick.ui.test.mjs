import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const DOCS_MADE = 'N01-U03';

function mount(app) {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value', (_req, res) => res.json({ use_cases: {}, run: { at_stake: [], saved: [], mvps_measured: 0 } }));
  app.get('/api/inspire/value/estimates', (_req, res) => res.json({ use_cases: {}, totals: null }));
  app.get('/api/inspire/value/yearly', (_req, res) => res.json({ use_cases: {} }));
  app.get('/api/inspire/value/answers/history', (_req, res) => res.json({ history: [] }));
}
const docsFlag = async (page) => {
  await page.route(/\/api\/inspire\/usecases\?/, async (route) => {
    const response = await route.fetch();
    const body = await response.json().catch(() => ({}));
    const rows = (body.usecases || []).filter((r) => String(r.id) !== DOCS_MADE);
    rows.push({ ...((body.usecases || []).find((r) => String(r.id) === DOCS_MADE) || { id: DOCS_MADE, session_id: 42, use_case: 'Segment shoppers', Name: 'Segment shoppers' }),
      docs_generated_at: '2026-11-23T10:00:00Z' });
    await route.fulfill({ response, json: { ...body, usecases: rows } });
  });
};

test('REQ-512f: the first click on the Docs head lists the use case with docs first, the second click puts it last', async () => {
  const ui = await openUi('results', REVIEW_STATE, '', { mount, init: docsFlag });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    const list = page.getByRole('region', { name: 'Use case list' });
    await list.locator('[data-use-case-row]').first().waitFor({ timeout: 15000 });
    await list.locator(`[data-use-case-row][data-use-case-no="${DOCS_MADE}"] [data-docs-made]`).waitFor({ timeout: 10000 });
    const order = () => list.locator('[data-use-case-row]').evaluateAll((els) => els.map((e) => e.dataset.useCaseNo));
    const head = list.locator('[data-sort-head="docs"]');
    await head.click();
    assert.equal(await head.getAttribute('aria-sort'), 'ascending');
    assert.equal((await order())[0], DOCS_MADE, 'first click: the use case with docs is first');
    await head.click();
    assert.equal(await head.getAttribute('aria-sort'), 'descending');
    assert.equal((await order()).at(-1), DOCS_MADE, 'second click reverses: the use case with docs is last');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
