// c51 A24 (REQ-763): typing a use case key by key in the full wizard's Match "Your use cases" step must not loop (React error #185,
// "Maximum update depth exceeded") at laptop or phone width. The walk opens Start, picks Match, then types into the textarea.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [], catalogs: ['main', 'sales', 'sandbox'] };
const TYPED = 'Forecast franchise sales: Predict weekly sales per franchise';
const SIZES = [['laptop', 1280, 800], ['phone', 390, 844]];

for (const [name, width, height] of SIZES) {
  test(`REQ-763: typing one use case key by key at ${name} width (${width}x${height}) raises no page error (must-fail on the base)`, async () => {
    const ui = await openUi('choose', EMPTY, '', {});
    const { page } = ui;
    try {
      await page.setViewportSize({ width, height });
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
