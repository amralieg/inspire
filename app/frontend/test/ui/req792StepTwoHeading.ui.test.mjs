import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };

test('REQ-792: step 1 has no "What would you like to do?" question, step 2 asks it', async () => {
  const ui = await openUi('choose', EMPTY);
  try {
    await ui.page.locator('[data-start-new]').first().click();
    const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.locator('[data-wiz-step="start"]').waitFor({ timeout: 15000 });
    await dialog.getByPlaceholder(BUSINESS).waitFor();
    assert.equal(await dialog.getByPlaceholder(BUSINESS).isVisible(), true, 'step 1 has the business name');
    assert.equal(await dialog.locator('#run-currency').isVisible(), true, 'step 1 has the currency');
    const profile = dialog.locator('label', { hasText: 'Load a saved profile (optional)' });
    assert.equal(await profile.isVisible(), true, 'step 1 has the profile, marked optional');
    assert.equal(await dialog.getByText('Business Name', { exact: false }).first().isVisible(), true);
    assert.equal(await profile.locator('[class*="triangle-alert"], [class*="alert-triangle"], [class*="circle-alert"], [class*="octagon-alert"], [role="alert"], .text-error-fg').count(), 0, 'no danger sign on the profile');
    assert.equal(await profile.getByText('required', { exact: false }).count(), 0, 'the profile is not marked required');
    assert.equal(await dialog.locator('[data-wiz-step="start"] [data-launch-profile-error], [data-wiz-step="start"] [role="alert"]').count(), 0, 'no warning on step 1');
    const question = dialog.getByText('What would you like to do?', { exact: true });
    assert.equal(await question.count(), 0, 'the question is not on step 1');
    await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
    await dialog.getByRole('button', { name: /^(Next|Find suitable for me)$/ }).click();
    await dialog.locator('[data-wiz-path="discover"]').waitFor({ timeout: 10000 });
    assert.equal(await question.count(), 1, 'step 2 asks What would you like to do?');
    assert.equal(await question.isVisible(), true);
  } finally {
    await ui.close();
  }
});
