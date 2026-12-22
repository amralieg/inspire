import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, toSummary, totalsQueryMissing } from './uiSupport.mjs';

test.after(closeBrowser);

const OWNER = ['owner', 'example.com'].join('@');
const ME = { me: { userName: OWNER, displayName: 'Owner' } };
const totalsWith = (status) => (app) => app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({
  run: { totals: [], n: 1, n_calculated: 0, n_estimated: 0, n_none: 0, by_verb: [] },
  use_cases: { 'N01-U01': { status, currency: 'USD', low: '4000', high: '8000', amount: '8000' } },
}));

for (const build of ['standard', 'advanced']) {
  test(`REQ-457 ${build}: a measured value on the last step shows the number only, no KPI target or holdout settings`, async () => {
    const ui = await openUi('wizard', ME, '', { build, mount: totalsWith('measured') });
    const { page, pageErrors } = ui;
    try {
      await toSummary(page);
      const panel = page.locator('[data-mvp-value]');
      await panel.waitFor({ timeout: 20000 });
      await panel.getByText('This amount is measured by the MVP', { exact: false }).waitFor({ timeout: 20000 });
      assert.equal(await page.locator('[data-measure-settings]').count(), 0, 'the measure settings are not in the build wizard');
      assert.equal(await page.locator('[data-measure-editor]').count(), 0, 'the measure editor is not in the build wizard');
      assert.equal(await page.getByRole('checkbox', { name: /hold back/i }).count(), 0, 'no holdout control on the last step');
      assert.doesNotMatch(await page.locator('main, body').first().innerText(), /How the MVP measures it/);
      assert.deepEqual(pageErrors, []);
    } finally {
      await ui.close();
    }
  });
}
