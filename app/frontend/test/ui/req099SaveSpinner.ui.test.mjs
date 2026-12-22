import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

test('REQ-099: while Accept and save is in flight the button shows a spinning icon and the word Saving, and the dialog closes after the reply', async () => {
  const puts = [];
  const { ui, card, page } = await openCard(mountWizard({ puts, putDelay: 2500 }));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'terms');
    await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    await dialog.locator('[data-value-accept]').check();
    await dialog.getByRole('button', { name: 'Accept and save' }).click();
    const saving = dialog.getByRole('button', { name: /Saving/ });
    await saving.waitFor({ timeout: 5000 });
    assert.equal(await saving.isDisabled(), true, 'the button is off while saving');
    assert.equal(await saving.locator('svg.animate-spin').count(), 1, 'a spinner shows in the Save button');
    await dialog.waitFor({ state: 'hidden', timeout: 15000 });
    assert.equal(puts.length, 1);
  } finally { await ui.close(); }
});
