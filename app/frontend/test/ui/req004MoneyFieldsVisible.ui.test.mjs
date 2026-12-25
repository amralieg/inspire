import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, goToStep, openUi, setDark, stubMoney } from './uiSupport.mjs';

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

test('the money rule text boxes use the theme border colour in dark mode, not the browser default (REQ-004)', async () => {
  const ui = await openUi('wizard', ME, '', { init: stubPreview });
  const { page } = ui;
  try {
    await goToStep(page, 'Measure');
    await setDark(page, true);
    await page.locator('[data-money-next]').click();
    for (const sel of ['[data-money-window]', '[data-money-statuses]']) {
      const box = page.locator(sel);
      await box.waitFor();
      const same = await box.evaluate((el) => {
        const probe = document.createElement('div');
        probe.className = 'border border-border-strong';
        el.parentElement.appendChild(probe);
        const want = getComputedStyle(probe).borderTopColor;
        probe.remove();
        const got = getComputedStyle(el).borderTopColor; return { ok: got === want, got, want, w: getComputedStyle(el).borderTopWidth, tp: getComputedStyle(el).transitionProperty, v: getComputedStyle(el).getPropertyValue('--t-border-strong'), cs: getComputedStyle(el).color, dark: document.documentElement.className, cls: el.className };
      });
      assert.equal(same.ok, true, `${sel} border uses the theme border colour: ${JSON.stringify(same)}`);
    }
  } finally {
    await ui.close();
  }
});
