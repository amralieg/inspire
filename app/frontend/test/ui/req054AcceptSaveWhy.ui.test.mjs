import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

test('REQ-054: Accept and save is off until the tick and says what is missing, naming it as the button description; ticking removes the reason and enables it', async () => {
  const { ui, card, page } = await openCard(mountWizard());
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'terms');
    const save = dialog.getByRole('button', { name: 'Accept and save' });
    await save.waitFor();
    assert.equal(await save.isDisabled(), true, 'save is off before the tick');
    const hint = dialog.locator('#story-tick-hint');
    assert.equal((await hint.innerText()).trim(), 'Tick accept to proceed');
    assert.equal(await save.getAttribute('aria-describedby'), 'story-tick-hint');
    await dialog.locator('[data-value-accept]').check();
    assert.equal(await save.isDisabled(), false, 'save is on after the tick');
    assert.equal(await dialog.locator('#story-tick-hint').count(), 0, 'the reason is gone');
    assert.equal(await save.getAttribute('aria-describedby'), null);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
