// REQ-1542 option A (recommended, D-G55-1): the Value story page leads with one big yearly number and three plain tiles, above the story.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

test('REQ-1542 A: the story page shows the big yearly number and the Pays back in, Profit over 3 years and How much we trust it tiles before the headline', async () => {
  const { ui, card, page } = await openCard(mountWizard());
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'story:draft');
    const summary = dialog.locator('[data-wizard-page="story:draft"] [data-story-summary]');
    assert.equal(await summary.count(), 1);
    assert.equal(await summary.locator('[data-story-big]').count(), 1);
    assert.deepEqual(await summary.locator('[data-story-tile]').evaluateAll((els) => els.map((e) => [e.getAttribute('data-story-tile'), e.querySelector('p').textContent])),
      [['payback', 'Pays back in'], ['profit', 'Profit over 3 years'], ['trust', 'How much we trust it']]);
    assert.match(await summary.locator('[data-story-tile="trust"]').innerText(), /\d+ of \d+ numbers come from your data\./);
    assert.ok(await dialog.locator('[data-story-summary], [data-story-headline]').evaluateAll((els) => els[0].hasAttribute('data-story-summary')));
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
