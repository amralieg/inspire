import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, goToStep, openUi, stubMoney } from './uiSupport.mjs';

test.after(closeBrowser);

const ME = { me: { userName: ['owner', 'example.com'].join('@'), displayName: 'Owner' } };
const stubPreview = (page) => stubMoney('value-preview', () => ({ rows: [{ stake: 1, currency: 'USD' }] }), [])(page);

test('REQ-004: the Closed periods and Statuses boxes draw the theme border colour, not the browser default', async () => {
  const ui = await openUi('wizard', ME, '', { init: stubPreview });
  const { page } = ui;
  try {
    await goToStep(page, 'Measure');
    await page.locator('[data-money-next]').click();
    for (const sel of ['[data-money-window]', '[data-money-statuses]']) {
      const box = page.locator(sel);
      await box.waitFor();
      const look = await box.evaluate((el) => {
        const probe = document.createElement('div');
        probe.className = 'border border-border-strong';
        el.parentElement.appendChild(probe);
        const want = getComputedStyle(probe).borderTopColor;
        probe.remove();
        const s = getComputedStyle(el);
        return { want, got: s.borderTopColor, width: parseFloat(s.borderTopWidth), radius: parseFloat(s.borderTopLeftRadius) };
      });
      assert.equal(look.got, look.want, `${sel} border colour`);
      assert.equal(look.width, 1, `${sel} border is one pixel`);
      assert.ok(look.radius > 0, `${sel} is rounded like the other inputs`);
    }
  } finally {
    await ui.close();
  }
});
