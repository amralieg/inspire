import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { appInfo, openApp, serveDist } from './harness.mjs';

const WAITING = {
  state: 'waiting_for_access',
  message: 'This App is waiting for access to its data.',
  tables: ['main.pricing.items'],
  owners: ['Dana Ortiz'],
  detail: "[PERMISSION_DENIED] User does not have SELECT on Table 'main.pricing.items'.",
};

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

test('REQ-040: a page the App cannot read is one waiting page naming the owner and the reason, with Check again and no per-card errors', async () => {
  const { page, context } = await openApp(browser, served.base, appInfo({}), {
    ready: '[data-permission-dialog]', routes: { page: ({ json }) => json(200, WAITING) },
  });
  try {
    const view = page.locator('[data-permission-dialog]');
    await view.waitFor({ timeout: 15000 });
    const said = await view.innerText();
    assert.match(said, /This App is waiting for access to its data/, 'the page title');
    assert.match(said, /Dana Ortiz/, 'the owner to ask');
    assert.match(said, /cannot read the tables this page uses yet/, 'the reason');
    assert.equal(await page.getByRole('button', { name: 'Check again' }).count(), 1, 'Check again');
    assert.equal(await page.locator('.tile-err').count(), 0, 'no per-card error beside the waiting page');
    assert.equal(await page.locator('[data-card]').count(), 0, 'the cards are replaced, not shown with errors');
  } finally {
    await context.close();
  }
});
