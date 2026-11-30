// FX-87 (REQ-485): a below-bar card with no value shows exactly one value call to action, the Calculate box stays inside the card,
// and the rename pencil stays on the title's last line.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';
import { openReader } from './reviewRows.mjs';

test.after(closeBrowser);

const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1',
  inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const RAW = 'the columns it needs hold too few values (arrival_delay_minutes=10,haul_type=10); relevance check';
const LONG = 'Rebalance Weekly Frequencies on Mismatched Routes Across The Whole Regional Network Every Planning Cycle';
const results = () => ({
  ...REVIEW_RESULTS,
  domains: REVIEW_RESULTS.domains.map((d) => ({ ...d, use_cases: d.use_cases.map((uc) => (uc.No === 'N01-U02'
    ? { ...uc, Name: LONG, meets_quality_bar: 'N', below_bar_reason: RAW } : uc)) })),
});
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/value', (_req, res) => res.json({ use_cases: {}, run: { at_stake: [], saved: [], mvps_measured: 0 } }));
  app.get('/api/inspire/value/yearly', (_req, res) => res.json({ use_cases: {} }));
  app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
  app.get('/api/inspire/value/answers/history', (_req, res) => res.json({ history: [] }));
  app.get('/api/inspire/value/estimates', (_req, res) => res.json({ use_cases: { 'N01-U02': { status: 'set_rule', app: 'App' } } }));
};

for (const width of [1280, 1440]) {
  test(`at ${width}px a below-bar card with no value shows one value call to action, inside the card, with a plain reason`, async () => {
    const ui = await openUi('results', { ...REVIEW_STATE, results: results() }, '', { mount });
    const { page } = ui;
    try {
      await page.setViewportSize({ width, height: 800 });
      const list = page.getByRole('region', { name: 'Use case list' });
      await list.locator('[data-use-case-row]').first().waitFor();
      const card = list.locator('[data-use-case-row]').filter({ has: page.locator('[data-testid="quality-bar-chip"][data-meets="no"]') }).first();
      await card.locator('[data-value-calculate]').waitFor();
      const ctas = (await card.locator('[data-value-calculate]').count()) + (await card.locator('[data-value-estimate="set-rule"]').count());
      assert.equal(ctas, 1, 'exactly one value call to action');
      const outer = await card.boundingBox();
      const box = await card.locator('[data-value-calculate]').boundingBox();
      assert.ok(box.x >= outer.x && box.x + box.width <= outer.x + outer.width + 0.5, `the Calculate box (${box.x}+${box.width}) sits inside the card (${outer.x}+${outer.width})`);
      // The row keeps the reason in the chip's title; the reader shows it in full under the name.
      assert.doesNotMatch(await card.locator('[data-testid="quality-bar-chip"]').getAttribute('title'), /_|=\d|relevance/);
      const reason = await (await openReader(page, card)).locator('[data-testid="quality-bar-reason"]').innerText();
      assert.doesNotMatch(reason, /_|=\d|relevance/, reason);
      assert.deepEqual(ui.pageErrors, []);
    } finally {
      await ui.close();
    }
  });
}

// RC5-VAL-01 T-593-C4-01: a row with no measured value keeps its Calculate button and shows the reason the run recorded for it.
test('RC5-VAL-01: a row whose value was not measured shows its recorded reason beside the Calculate button', async () => {
  const WHY = 'Value not measured yet: measure the total of order_amount over a time window.';
  const rows = () => ({ ...REVIEW_RESULTS, domains: REVIEW_RESULTS.domains.map((d) => ({ ...d, use_cases: d.use_cases.map((uc) => (uc.No === 'N01-U01'
    ? { ...uc, 'Value Estimate': { status: 'not measured yet', text: WHY }, value_estimate_text: WHY } : uc)) })) });
  const ui = await openUi('results', { ...REVIEW_STATE, results: rows() }, '', { mount });
  const { page } = ui;
  try {
    const list = page.getByRole('region', { name: 'Use case list' });
    await list.locator('[data-use-case-row]').first().waitFor();
    const row = list.locator('[data-use-case-row]').first();
    await row.locator('[data-value-calculate]').waitFor();
    assert.match(await row.locator('[data-value-reason]').innerText(), /Value not measured/);
  } finally {
    await ui.close();
  }
});
