// REQ-003 (pin): on the last wizard page (Review & build) the vibes box is visible without scrolling, and the chosen options are listed below it
// (the options have no scroll of their own since RC7-C-03: the one scroll is the dialog body).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, goToStep, openSettings, openUi } from './uiSupport.mjs';
import { STUDIO_STATE } from './implementFixtures.js';

test.after(closeBrowser);

test('REQ-003: Review & build shows the vibes box in full at 1280x800, with the chosen options listed below it', async () => {
  const ui = await openUi('implement', STUDIO_STATE);
  const { page } = ui;
  try {
    await page.locator('[data-asset-tiles]').waitFor({ timeout: 20000 });
    const wizard = await openSettings(page);
    await goToStep(page, 'Review & build');
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(150);
    const vibes = await wizard.locator('[data-vibes="mvp"] textarea').boundingBox();
    assert.ok(vibes, 'the vibes box is on the Review & build step');
    assert.ok(vibes.y >= 0 && vibes.y + vibes.height <= 800, `the vibes box sits fully on the first screen (y=${vibes.y}, h=${vibes.height})`);
    const picked = await wizard.locator('[data-picked-summary]').boundingBox();
    assert.ok(picked && picked.y > vibes.y, 'the chosen options are listed after the vibes box');
    assert.ok(await wizard.locator('[data-picked-row]').count() > 0, 'there are chosen options to read');
  } finally {
    await ui.close();
  }
});
