// REQ-442: the real "Calculate now" button of CalculateValueDialog drives the real handler: one PUT with calculated false, then the Save step.
// Fails if the button or its handler is removed (the answers are built by the dialog, not by the test).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { openCard, openWizard } from './valueWizardSupport.mjs';
import { mountReq507 } from './req507Support.mjs';

test.after(closeBrowser);

test('REQ-442: clicking Calculate now on the Kinds page saves a Provisional estimate and opens the Save step', async () => {
  const puts = [];
  const { ui, card, page } = await openCard(mountReq507({ puts }));
  try {
    const dialog = await openWizard(page, card);
    for (let i = 0; i < 24; i += 1) {
      if (await dialog.locator('[data-wizard-page="kinds"]').count()) break;
      const prev = await dialog.locator('[data-wizard-page]').first().getAttribute('data-wizard-page', { timeout: 15000 });
      await dialog.getByRole('button', { name: 'Next', exact: true }).click();
      await page.waitForFunction((p) => document.querySelector('[role=dialog] [data-wizard-page]')?.getAttribute('data-wizard-page') !== p, prev, { timeout: 15000 });
    }
    const button = dialog.getByRole('button', { name: 'Calculate now', exact: true });
    await button.waitFor({ timeout: 15000 });
    assert.equal(await button.isEnabled(), true);
    await button.click();
    await dialog.locator('[data-wizard-page="save"]').waitFor({ timeout: 15000 });
    assert.equal(puts.length, 1, 'the click sends exactly one save');
    assert.equal(puts[0].answers.calculated, false, 'a Provisional estimate, not a reviewed calculation');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
