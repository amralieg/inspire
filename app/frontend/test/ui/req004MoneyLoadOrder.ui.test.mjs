import test from 'node:test';
import assert from 'node:assert/strict';
import { built, builtSpec } from './implementFixtures.js';
import { closeBrowser, openUi, openMeasureSettings } from './uiSupport.mjs';

test.after(closeBrowser);

const ME = { me: { userName: ['owner', 'example.com'].join('@'), displayName: 'Owner' } };
const SAVED_MONEY = { currency: 'per_currency', value: { method: 'fixed', amount: 7, currency: 'EUR' } };

// REQ-004 (deterministic): the use case load is held until the default money rule has landed, so the order is fixed: default rule first, load second.
// The held answer is released only after the saved answers and the table profile (what the default rule waits for) were answered and the page settled.
async function openHeld(overrides) {
  let release;
  const gate = new Promise((done) => { release = done; });
  const ui = await openUi('wizard', { ...ME, ...overrides }, '', {
    init: async (page) => {
      await page.route('**/api/inspire/implement/context?*', async (route) => { await gate; await route.continue(); });
    },
  });
  const { page } = ui;
  await Promise.all([
    page.waitForResponse((r) => r.url().includes('/api/inspire/value/answers')),
    page.waitForResponse((r) => r.url().includes('/api/grouping/profile')),
  ]);
  await page.evaluate(() => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 300))); }));
  release();
  return ui;
}

test('a new MVP whose default money rule landed before the use case loaded still shows the money rule text boxes (REQ-004)', async () => {
  const ui = await openHeld({});
  try {
    await openMeasureSettings(ui.page);
    await ui.page.locator('[data-money-next]').click();
    await ui.page.locator('[data-money-window]').waitFor({ timeout: 15000 });
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('an edited plan keeps its own saved money when the default rule landed first (REQ-004)', async () => {
  const spec = { ...builtSpec(), money: SAVED_MONEY };
  const ui = await openHeld({ history: [built({ spec_json: JSON.stringify(spec) })] });
  try {
    await openMeasureSettings(ui.page);
    const text = await ui.page.locator('[role="dialog"]').last().innerText(); // the dialog's "How the MVP measures it" line reads the saved rule
    assert.match(text, /EUR, each currency on its own/, text);
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
