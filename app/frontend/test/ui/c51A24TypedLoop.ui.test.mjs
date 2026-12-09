// c51 A24 (REQ-763): typing a use case key by key in the full wizard's Match "Your use cases" step must not loop (React error #185,
// "Maximum update depth exceeded") at laptop or phone width. The walk opens Start, picks Match, then types into the textarea.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until, totalsQueryMissing } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
// The page behind the wizard is a Start list with finished runs and their value totals, as on a live deployment.
const ago = (ms) => new Date(Date.now() - ms).toISOString();
const sessions = ['81', '82', '83'].map((sid, i) => ({ session_id: sid, business_name: `Run ${sid}`, completed_percent: 100, processing_status: 'done', create_at: ago(60000 * (i + 1)), completed_on: ago(60000 * (i + 1)), business_runs: 1, business_rank: 1,
  usecase_overview: { total: 3, high: 1, meets: 2, below: 1, domains: 2, docs: 4, unread: {}, avg_inspire_score: 6, preview_use_cases: [], use_case_titles: ['A', 'B', 'C'] } }));
const value = (amount) => ({ totals: [{ currency: 'USD', amount, calculated: 0, estimated: amount }], n: 3, n_calculated: 0, n_estimated: 1, n_measured: 0, n_none: 0, n_shared: 0 });
const TOTALS = { runs: sessions.map((s, i) => ({ session_id: s.session_id, run_value: value(1e6 * (i + 1)) })), all: value(6e6), truncated: false, cap: 20 };
const EMPTY = { sessions, portfolioRuns: [{ runs: '3', businesses: '3' }], portfolioUseCases: [], portfolioMvps: [], catalogs: ['main', 'sales', 'sandbox'] };
const mount = (app) => app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(TOTALS));
const TYPED = 'Forecast franchise sales: Predict weekly sales per franchise';
const SIZES = [['laptop', 1280, 800], ['phone', 390, 844]];

for (const [name, width, height] of SIZES) {
  test(`REQ-763: typing one use case key by key at ${name} width (${width}x${height}) raises no page error (must-fail on the base)`, async () => {
    const ui = await openUi('choose', EMPTY, '', { mount });
    const { page } = ui;
    try {
      await page.setViewportSize({ width, height });
      await page.locator('[data-run="83"]').waitFor({ timeout: 20000 });
      await page.locator('[data-start-new]').first().click();
      const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
      await dialog.waitFor({ timeout: 15000 });
      const next = dialog.getByRole('button', { name: 'Next', exact: true });
      await dialog.getByPlaceholder(BUSINESS).fill('c47a_A24');
      await next.click();
      await dialog.locator('[data-wiz-path="match"]').click();
      await next.click();
      const step = dialog.locator('[data-wiz-step="usecases"]');
      await step.waitFor();
      const box = step.getByRole('textbox', { name: 'Your use cases' });
      await box.click();
      await box.pressSequentially(TYPED, { delay: 5 });
      await until(async () => /1 use case read/.test(await step.innerText()), '"1 use case read" shows');
      await until(async () => !(await next.isDisabled()), 'Next is on after a typed use case');
      assert.deepEqual(ui.pageErrors.filter((line) => !/status of 40[134]/.test(line)), []);
    } finally { await ui.close(); }
  });
}
