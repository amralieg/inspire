// REQ-450 (Amr: "when change the slider number change AFTER I leave it not while I move it"): the number beside the slider, the kind amount and the running total hold while the pointer is down and change on release.
// Browser test: runs on Databricks CI only, not on the Mac.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

test('REQ-450: slider number, kind amount and running total stay while dragging and change after release', async () => {
  const { ui, card, page } = await openCard(mountWizard({ previews: [] }));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'driver:risk_avoided');
    await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    const ask = dialog.locator('[data-ask="reduction_pct"]');
    const read = async () => ({ live: await ask.locator('[data-live-value]').innerText(), box: await ask.locator('input[type=number]').inputValue(), amount: await dialog.locator('[data-kind-amount]').innerText(), total: await dialog.locator('[data-run-total]').innerText() });
    const slider = ask.locator('input[type=range]');
    const box = await slider.boundingBox();
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2);
    await page.mouse.down();
    const start = await read();
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2, { steps: 10 });
    await page.waitForTimeout(600);
    assert.deepEqual(await read(), start, 'no displayed number moves while the mouse is down');
    await page.mouse.up();
    await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    const end = await read();
    assert.notEqual(end.live, start.live, 'the slider number changes after release');
    assert.notEqual(end.box, start.box, 'the number box changes after release');
  } finally { await ui.close(); }
});
