import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, goToStep, openUi, stubMoney } from './uiSupport.mjs';

test.after(closeBrowser);

const ME = { me: { userName: ['owner', 'example.com'].join('@'), displayName: 'Owner' } };
const stubPreview = (page) => stubMoney('value-preview', () => ({ rows: [{ stake: 1, currency: 'USD' }] }), [])(page);

// REQ-004: the live walk found the money rule's text boxes rendered as blank space. Being on screen is not enough: a box needs a drawn edge or fill.
test('the money rule text boxes draw an edge, so a person can see where to type (REQ-004)', async () => {
  const ui = await openUi('wizard', ME, '', { init: stubPreview });
  const { page } = ui;
  try {
    await goToStep(page, 'Measure');
    await page.locator('[data-money-next]').click();
    for (const sel of ['[data-money-window]', '[data-money-statuses]']) {
      const box = page.locator(sel);
      await box.waitFor();
      const look = await box.evaluate((el) => { const s = getComputedStyle(el); return { edge: parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none', fill: s.backgroundColor }; });
      assert.equal(look.edge, true, `${sel} has a visible border (background ${look.fill})`);
    }
    assert.deepEqual(ui.pageErrors, []);
  } finally {
    await ui.close();
  }
});
