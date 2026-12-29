import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

test('REQ-594e: on the terms step the tick box sits below the terms text, Accept and save is off until it is ticked, ticking enables it and unticking turns it off again', async () => {
  const { ui, card, page } = await openCard(mountWizard({ puts: [] }));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'terms');
    await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    const text = await dialog.locator('[data-value-disclaimer]').first().boundingBox();
    const tick = dialog.locator('[data-value-accept]');
    const box = await tick.boundingBox();
    assert.ok(text && box && box.y >= text.y + text.height - 1, 'the tick box is below the terms text');
    const accept = dialog.getByRole('button', { name: 'Accept and save' });
    assert.equal(await tick.isChecked(), false, 'the tick starts off');
    assert.equal(await accept.isDisabled(), true, 'untick: Accept and save is off');
    await tick.check();
    assert.equal(await accept.isDisabled(), false, 'ticked: Accept and save is on');
    await tick.uncheck();
    assert.equal(await accept.isDisabled(), true, 'unticked again: Accept and save is off');
  } finally { await ui.close(); }
});
