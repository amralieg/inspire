import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const flood = () => {
  const lines = (el) => el.innerText.split('\n').map((x) => x.trim()).filter(Boolean);
  const refine = [...document.querySelectorAll('body *')].filter((el) => !el.children.length && /refine (its )?score/i.test(el.textContent)).length;
  const banners = [...document.querySelectorAll('[role="status"],[role="alert"],[aria-live]')].filter((el) => el.offsetParent).map((el) => lines(el).length);
  return { refine, longest: Math.max(0, ...banners) };
};

const settle = async (page) => { await page.waitForTimeout(600); return page.evaluate(flood); };

test('REQ-452: closing the value dialog with Close leaves no refine banner and no flood of lines on screen', async () => {
  const { ui, card, page } = await openCard(mountWizard({}));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'driver:time_saved');
    await dialog.getByRole('button', { name: 'Close' }).first().click();
    await dialog.waitFor({ state: 'hidden', timeout: 5000 });
    const seen = await settle(page);
    assert.equal(seen.refine, 0, 'no refine message after Close');
    assert.ok(seen.longest <= 3, `a status region shows ${seen.longest} lines after Close`);
  } finally { await ui.close(); }
});

test('REQ-452: saving a value and closing leaves no refine banner and no flood of lines on screen', async () => {
  const { ui, card, page } = await openCard(mountWizard({ puts: [] }));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'driver:time_saved');
    await dialog.locator('[data-ask="cost_per_hour"] input[type=number]').fill('60');
    await goTo(dialog, 'terms');
    await dialog.locator('[data-preview-state="ready"]').waitFor({ timeout: 15000 });
    await dialog.getByLabel('I have read and accept these terms').check();
    await dialog.getByRole('button', { name: 'Accept and save' }).click();
    await dialog.waitFor({ state: 'hidden', timeout: 5000 });
    const seen = await settle(page);
    assert.equal(seen.refine, 0, 'no refine message after save');
    assert.ok(seen.longest <= 3, `a status region shows ${seen.longest} lines after save`);
  } finally { await ui.close(); }
});

test('REQ-452 must-fail: a banner of near-duplicate refine lines is caught', async () => {
  const { ui, page } = await openCard(mountWizard({}));
  try {
    await page.evaluate(() => {
      const b = document.createElement('div'); b.setAttribute('role', 'status');
      for (let i = 0; i < 30; i += 1) { const p = document.createElement('p'); p.textContent = `Refine its score to ${i} so the order follows the value?`; b.appendChild(p); }
      document.body.appendChild(b);
    });
    const seen = await page.evaluate(flood);
    assert.equal(seen.refine, 30);
    assert.equal(seen.longest, 30);
  } finally { await ui.close(); }
});
