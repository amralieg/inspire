// RC7W-W5-03 (Amr): the Results page Excel is named like the plan files, <business>_use_cases.xlsx.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, toView, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { SCORED, mountReview } from './req512Support.mjs';
import { defaultDocOptions, planFiles } from '../../src/lib/docgen/docOptions.js';

test.after(closeBrowser);

test('RC7W-W5-03: the Results Excel download name equals the planFiles name for the business', async () => {
  const expected = planFiles({ ...defaultDocOptions('English', 2), businessName: 'Acme Retail', kinds: ['xlsx'], languages: ['English'] })[0].name;
  assert.equal(expected, 'Acme_Retail_use_cases.xlsx');
  const sessions = REVIEW_STATE.sessions.map((r) => ({ ...r, business_name: 'Acme Retail', widget_values: { ...r.widget_values, business: 'Acme Retail' } }));
  const ui = await openUi('results', { ...REVIEW_STATE, sessions, results: SCORED }, '', { mount: mountReview });
  const page = ui.page;
  await page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]').first().waitFor({ timeout: 15000 });
  try {
    await toView(page, 'Use cases');
    await page.getByRole('button', { name: /^More filters/ }).click();
    const [download] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.getByRole('button', { name: /^Download Excel/ }).click()]);
    assert.equal(download.suggestedFilename(), expected);
    const [csv] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), page.getByRole('button', { name: /^Download CSV/ }).click()]);
    assert.equal(csv.suggestedFilename(), 'Acme_Retail_use_cases.csv');
  } finally {
    await ui.close();
  }
});
