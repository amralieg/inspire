// REQ-1542 (D-C127-2): the value wizard follows wireframe option A: the steps stand in a side column and a live value box stays in view.
import test from 'node:test';
import assert from 'node:assert/strict';
import { VALUE_STEPS } from '../../src/lib/valueSteps.js';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

for (const size of [{ width: 1440, height: 900 }, { width: 1280, height: 800 }]) {
  test(`REQ-1542 D-C178-8 ${size.width}x${size.height}: the steps stand in a row at the top with no side column left of the body, and the live value box shows the total once a kind is open`, async () => {
    const { ui, card, page } = await openCard(mountWizard());
    try {
      await page.setViewportSize(size);
      const dialog = await openWizard(page, card);
      const steps = dialog.locator('ol[aria-label="Steps"]');
      await steps.waitFor({ timeout: 15000 });
      const [bodyBox, listBox] = await Promise.all([dialog.locator('[data-wizard-body]').boundingBox(), steps.boundingBox()]);
      assert.equal(await dialog.locator('[data-wizard-rail]').count(), 0, 'no side column left of the body');
      assert.ok(listBox.y + listBox.height <= bodyBox.y + 1, 'the steps are above the body');
      assert.ok(listBox.height < VALUE_STEPS.length * 20, 'the steps are one row, not a column');
      const live = dialog.locator('[data-value-side-box]');
      await live.waitFor();
      assert.match(await live.innerText(), /Pick the records first/, 'no money before the Data step is done');
      await goTo(dialog, 'driver:risk_avoided');
      await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
      await dialog.locator('[data-live-amount]').getByText(/\d/).waitFor({ timeout: 15000 });
      assert.match(await live.innerText(), /per year/);
      assert.match(await live.innerText(), /Step \d+ of \d+/);
      const box = await live.boundingBox();
      assert.ok(box.x > bodyBox.x, 'the live value box stands right of the steps, inside the body');
      assert.deepEqual(ui.pageErrors, []);
    } finally { await ui.close(); }
  });
}

test('C178-VWIZ: the value dialog has no left side panel and the step navigation sits at the top', async () => {
  const { ui, card, page } = await openCard(mountWizard());
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    const dialog = await openWizard(page, card);
    const steps = dialog.locator('ol[aria-label="Steps"]');
    await steps.waitFor({ timeout: 15000 });
    assert.equal(await dialog.locator('[data-wizard-rail]').count(), 0, 'no left side panel');
    assert.equal(await steps.getAttribute('data-wizard-stepper-layout'), 'horizontal');
    const [stepsBox, bodyBox] = await Promise.all([steps.boundingBox(), dialog.locator('[data-wizard-body]').boundingBox()]);
    assert.ok(stepsBox.y + stepsBox.height <= bodyBox.y + 1, 'the steps are above the body');
    assert.ok(stepsBox.height < 80, 'the steps are one row, not a column');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
