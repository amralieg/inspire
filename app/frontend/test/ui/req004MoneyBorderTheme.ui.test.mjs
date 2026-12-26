import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, goToStep, openUi, setDark, stubMoney } from './uiSupport.mjs';

test.after(closeBrowser);

const ME = { me: { userName: ['owner', 'example.com'].join('@'), displayName: 'Owner' } };
const stubPreview = (page) => stubMoney('value-preview', () => ({ rows: [{ stake: 1, currency: 'USD' }] }), [])(page);

test('REQ-004: the Closed periods and Statuses boxes draw a one pixel rounded theme border in dark mode, not the browser default', async () => {
  const ui = await openUi('wizard', ME, '', { init: stubPreview });
  const { page } = ui;
  try {
    await goToStep(page, 'Measure');
    await setDark(page, true);
    await page.locator('[data-money-next]').click();
    for (const sel of ['[data-money-window]', '[data-money-statuses]']) {
      const box = page.locator(sel);
      await box.waitFor();
      const look = await box.evaluate((el) => {
        const s = getComputedStyle(el);
        return { got: s.borderTopColor, width: parseFloat(s.borderTopWidth), radius: parseFloat(s.borderTopLeftRadius) };
      });
      assert.notEqual(look.got, 'rgb(118, 118, 118)', `${sel} is not the browser default border colour`);
      assert.equal(look.width, 1, `${sel} border is one pixel`);
      assert.ok(look.radius > 0, `${sel} is rounded like the other inputs`);
    }
  } finally {
    await ui.close();
  }
});
