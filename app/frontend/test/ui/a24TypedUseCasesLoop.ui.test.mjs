// CUJ-A A24 (REQ-763): typing a use case key by key into the real Match wizard (not the step alone) must not loop (React error #185, Maximum update depth exceeded).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };

for (const [name, size] of [['laptop', { width: 1280, height: 720 }], ['phone', { width: 390, height: 844 }]]) test(`A24 REQ-763: typing one use case key by key in the Match wizard counts it and raises no update-depth error (${name})`, async () => {
  const ui = await openUi('choose', EMPTY, '');
  try {
    const { page } = ui;
    await page.setViewportSize(size);
    await page.locator('[data-start-new]').first().click();
    const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.locator('[data-wiz-step="start"]').waitFor({ timeout: 15000 });
    await dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Example Co');
    await dialog.getByRole('button', { name: 'Next' }).click();
    await dialog.locator('[data-wiz-path="match"]').click();
    await dialog.getByRole('button', { name: 'Next' }).click();
    const step = dialog.locator('[data-wiz-step="usecases"]');
    await step.waitFor({ timeout: 15000 });
    const box = step.getByRole('textbox', { name: 'Your use cases' });
    await box.click();
    for (let round = 0; round < 3; round += 1) {
      await box.fill('');
      await box.pressSequentially('Forecast franchise sales: Predict weekly sales per franchise', { delay: 5 });
      await step.getByText('1 use case read').waitFor({ timeout: 5000 });
    }
    assert.equal(await dialog.getByRole('button', { name: 'Next' }).isDisabled(), false, 'Next is enabled after a typed use case');
    assert.deepEqual(ui.pageErrors.filter((line) => !/status of 40[13]/.test(line)), [], 'no page error while typing');
  } finally { await ui.close(); }
});
