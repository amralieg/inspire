import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, goToStep, openSettings, openUi } from './uiSupport.mjs';
import { STUDIO_STATE } from './implementFixtures.js';

test.after(closeBrowser);

for (const [w, h] of [[1440, 900], [1366, 768]]) {
  test(`REQ-003: Review & build shows the whole vibes box without scrolling, above the chosen options, at ${w}x${h}`, async () => {
    const ui = await openUi('implement', STUDIO_STATE);
    const { page } = ui;
    try {
      await page.locator('[data-asset-tiles]').waitFor({ timeout: 20000 });
      const wizard = await openSettings(page);
      await goToStep(page, 'Review & build');
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(150);
      const body = wizard.locator('[data-wizard-body]');
      assert.equal(await body.evaluate((el) => el.scrollTop), 0, 'the body has not been scrolled');
      const vibes = await wizard.locator('[data-vibes="mvp"] textarea').boundingBox();
      const area = await body.boundingBox();
      assert.ok(vibes && area, 'the vibes box is on the step');
      assert.ok(vibes.y >= area.y - 1 && vibes.y + vibes.height <= area.y + area.height + 1, `the vibes box sits inside the visible body (y=${vibes.y}, h=${vibes.height}, body ${area.y}..${area.y + area.height})`);
      const picked = await wizard.locator('[data-picked-summary]').boundingBox();
      assert.ok(picked && picked.y > vibes.y, 'the chosen options are listed after the vibes box');
    } finally {
      await ui.close();
    }
  });
}
