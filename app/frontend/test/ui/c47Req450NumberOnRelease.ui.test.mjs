// REQ-450 (Amr: "when change the slider number change AFTER I leave it not while I move it"): the number beside the slider, the kind amount and the running total change live while the pointer is down (D-C62-3).
// Browser test: runs on Databricks CI only, not on the Mac.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

test('REQ-450 (D-C62-3): slider number, kind amount and running total change live while dragging', async () => {
  const { ui, card, page } = await openCard(mountWizard({ previews: [] }));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'driver:revenue_uplift');
    await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    const ask = dialog.locator('[data-ask="base_revenue_per_year"]');
    const read = async () => ({ live: await ask.locator('[data-live-value]').innerText(), box: await ask.locator('input[type=number]').inputValue(), amount: await dialog.locator('[data-kind-amount]').innerText(), total: await dialog.locator('[data-run-total]').innerText() });
    // The fixture's total is rounded to 3 digits, so drag the large money slider: a percent slider moves it too little to show.
    const slider = ask.locator('input[type=range]');
    const box = await slider.boundingBox();
    await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2);
    await page.mouse.down();
    const start = await read();
    await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2, { steps: 10 });
    await page.waitForTimeout(600);
    const drag = await read();
    assert.notEqual(drag.live, start.live, 'the slider number changes while the mouse is down');
    assert.notEqual(drag.box, start.box, 'the number box changes while the mouse is down');
    assert.notEqual(drag.amount, start.amount, 'the kind amount changes while the mouse is down');
    assert.notEqual(drag.total, start.total, 'the running total changes while the mouse is down');
    await page.mouse.up();
  } finally { await ui.close(); }
});
