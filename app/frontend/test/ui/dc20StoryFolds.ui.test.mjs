// D-C164-R13 (REQ-544): Ramp and cost, Share caused by this use case, Confidence and Market data are collapsed sections of the Value story.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

test('D-C164-R13: the Value story page holds four collapsed folds: Ramp and cost, Share caused by this use case, Confidence, Market data', async () => {
  const { ui, card, page } = await openCard(mountWizard());
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'story:draft');
    const folds = dialog.locator('[data-wizard-page="story:folds"] > details[data-story-fold]');
    assert.equal(await folds.count(), 4);
    assert.deepEqual(await folds.evaluateAll((els) => els.map((e) => [e.getAttribute('data-story-fold'), e.querySelector('summary').textContent.trim(), e.open])),
      [['ramp-cost', 'Ramp and cost', false], ['credit', 'Share caused by this use case', false], ['confidence', 'Confidence', false], ['market-data', 'Market data', false]]);
    await folds.nth(2).locator('summary').click();
    await folds.nth(2).getByRole('radio').first().waitFor();
    assert.ok(await folds.nth(2).getByRole('radio').count() >= 2);
    assert.equal(await dialog.locator('[data-story-numbers]').count(), 1);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
