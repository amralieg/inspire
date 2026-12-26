import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const ME = { userName: ['owner', 'example.com'].join('@'), displayName: 'Owner' };

test('REQ-166 must-fail case: while the spec loads the step bar is a loading line with no step list, no labels', async () => {
  let release;
  const held = new Promise((done) => { release = done; });
  const ui = await openUi('wizard', { me: ME }, '', {
    init: async (page) => {
      await page.route('**/api/inspire/implement/context?*', async (route) => {
        await held;
        await route.continue();
      });
    },
  });
  const { page } = ui;
  try {
    await page.locator('[data-step-bar-loading]').first().waitFor({ timeout: 15000 });
    assert.equal(await page.locator('[data-wizard-header] ol[aria-label="Steps"]').count(), 0, 'no step list while loading');
    assert.equal(await page.locator('[data-wizard-header] ol li').count(), 0, 'no step labels while loading');
    assert.match(await page.locator('[data-step-bar-loading]').first().innerText(), /Loading the steps/);
  } finally {
    release();
    await ui.close();
  }
});

test('REQ-166 must-keep case: once the spec is known the step list shows with one count and the loading line is gone', async () => {
  const ui = await openUi('wizard', { me: ME }, '');
  const { page } = ui;
  try {
    await page.locator('[data-wizard-header] ol[aria-label="Steps"] li').first().waitFor({ timeout: 15000 });
    assert.equal(await page.locator('[data-step-bar-loading]').count(), 0);
    const n = await page.locator('[data-wizard-header] ol li').count();
    assert.ok(n > 0);
  } finally {
    await ui.close();
  }
});
