// c44: Escape closes the Edit value dialog (its overlay and the value box used to stop keydown) and focus returns to the Edit button.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { mountWizard, openCard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const yearly = { verb: 'INCREASE REVENUE', period: 'Per Year', calculated: true, currency: 'USD', total: { unit: 'USD', amount: 250000 }, manual: { by: 'Finance team', reason: 'Q3 board figure' } };

test('Escape closes Edit value and focus returns to its opener', async () => {
  const { ui, card, page } = await openCard(mountWizard({ puts: [], putReply: { status: 200, body: { version: 3, yearly, disclaimer: 'x' } } }));
  try {
    const opener = card.getByRole('button', { name: 'Edit value' });
    await opener.click();
    const panel = page.getByRole('dialog', { name: 'Edit value' });
    await panel.waitFor();
    await page.keyboard.press('Escape');
    await panel.waitFor({ state: 'hidden', timeout: 3000 });
    assert.equal(await opener.evaluate((el) => el === document.activeElement), true, 'focus is back on the Edit button');
  } finally { await ui.close(); }
});
