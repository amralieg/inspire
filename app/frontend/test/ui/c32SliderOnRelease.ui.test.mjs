// c32_val1 RC7W-W4-04 (T-VAL-02, REQ-450): REQ-450 (Amr): while the mouse is held on a slider no preview is asked (the total stays); on release one is sent (owner decision D-AMR-02, Amr: change AFTER I leave it).
// Browser test: runs on Databricks CI only, not on the Mac.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

test('REQ-450: no preview request while the pointer is held on a slider; one after release', async () => {
  const previews = [];
  const { ui, card, page } = await openCard(mountWizard({ previews }));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'driver:risk_avoided');
    await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    const slider = dialog.locator('[data-ask="reduction_pct"] input[type=range]');
    const box = await slider.boundingBox();
    const before = previews.length;
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height / 2, { steps: 10 });
    await page.waitForTimeout(600);
    assert.equal(previews.length, before, 'nothing asked while the mouse is down');
    await page.mouse.up();
    await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    assert.ok(previews.length > before, 'a preview is asked after release');
  } finally { await ui.close(); }
});
