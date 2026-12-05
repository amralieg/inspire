// c32_val1 RC7W-W4-04 (T-VAL-02, REQ-450): REQ-450 (Amr): while the mouse is held and moving on a slider the total is asked live (throttled), not only on release.
// Browser test: runs on Databricks CI only, not on the Mac.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

test('REQ-450: previews are asked while the pointer is held and moving on a slider (must-fail on the base)', async () => {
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
    assert.ok(previews.length > before, 'a preview is asked while the mouse is still down');
    await page.mouse.up();
  } finally { await ui.close(); }
});
