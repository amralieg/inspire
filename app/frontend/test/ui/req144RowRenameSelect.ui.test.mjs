import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';

test.after(closeBrowser);

const TYPED = 'Churn early warning';

test('REQ-144 a list row renamed by double-click opens with the whole name selected, so the saved name is exactly what was typed and never new plus old', async () => {
  const posted = [];
  const ui = await openUi('results', REVIEW_STATE, '', { init: async (page) => {
    await page.route('**/api/inspire/usecase-name', async (route) => {
      posted.push(JSON.parse(route.request().postData() || '{}'));
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, name: posted.at(-1).name }) });
    });
  } });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    const row = page.locator('[data-use-case-row]').first();
    await row.waitFor();
    await idle(page);
    const before = (await row.locator('[data-row-name]').innerText()).trim();
    await row.locator('[data-row-name]').dblclick();
    const field = row.getByRole('textbox', { name: `Use case name for ${before}` });
    await field.waitFor();
    const selection = await field.evaluate((el) => [el.selectionStart, el.selectionEnd, el.value.length]);
    assert.deepEqual(selection, [0, before.length, before.length], 'the whole current name is selected on open');
    await page.keyboard.type(TYPED);
    await field.press('Enter');
    await page.waitForFunction((t) => document.querySelector('[data-use-case-row] [data-row-name]')?.innerText.trim() === t, TYPED, { timeout: 10000 });
    assert.equal(posted.length, 1, 'one save');
    assert.equal(posted[0].name, TYPED, 'the saved name is exactly what was typed, not the new name joined to the old');
  } finally {
    await ui.close();
  }
});
