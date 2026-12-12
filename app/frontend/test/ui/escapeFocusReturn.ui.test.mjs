import test from 'node:test';
import assert from 'node:assert/strict';
import { STUDIO_STATE, built } from './implementFixtures.js';
import { closeBrowser, openBuild } from './uiSupport.mjs';

test.after(closeBrowser);

// Run-3 walk (201133178544132): Escape on the use case details panel left focus on BODY, because the 5 s poll had replaced
// the "Use case details" button while the panel was open and the old node was no longer connected.
test('Escape on the use case details panel returns focus to the Use case details button, also after the row re-rendered', async () => {
  const ui = await openBuild({ ...STUDIO_STATE, history: [built()] });
  try {
    const { page } = ui;
    const opener = page.locator('[data-use-case-details]').first();
    await opener.focus();
    await opener.press('Enter');
    await page.locator('[data-use-case-drawer]').waitFor();
    // What the poll does: a fresh node takes the opener's place.
    await page.evaluate(() => {
      const old = document.querySelector('[data-use-case-details]');
      old.replaceWith(old.cloneNode(true));
      window.__swapped = !old.isConnected;
    });
    await page.keyboard.press('Escape');
    await page.locator('[data-use-case-drawer]').waitFor({ state: 'detached' });
    const seen = await page.evaluate(() => ({ marked: document.activeElement?.hasAttribute('data-use-case-details') ?? false, at: document.activeElement?.outerHTML.slice(0, 120), swapped: window.__swapped }));
    assert.ok(seen.marked, `focus is back on the Use case details button, was ${JSON.stringify(seen)}`);
  } finally {
    await ui.close();
  }
});
