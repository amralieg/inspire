// REQ-003 (scroll half): on Review & build the chosen options are reachable by scrolling the dialog body, at both desktop sizes and on a short window.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, goToStep, openSettings, openUi } from './uiSupport.mjs';
import { STUDIO_STATE } from './implementFixtures.js';

test.after(closeBrowser);

for (const [w, h] of [[1440, 900], [1280, 800], [1280, 420]]) {
  test(`REQ-003: Review & build body scrolls to the last chosen option at ${w}x${h}`, async () => {
    const ui = await openUi('implement', STUDIO_STATE);
    const { page } = ui;
    try {
      await page.locator('[data-asset-tiles]').waitFor({ timeout: 20000 });
      const wizard = await openSettings(page);
      await goToStep(page, 'Review & build');
      await page.setViewportSize({ width: w, height: h });
      await page.waitForTimeout(150);
      const body = wizard.locator('[data-wizard-body]');
      const overflowY = await body.evaluate((el) => getComputedStyle(el).overflowY);
      assert.match(overflowY, /auto|scroll/, 'the dialog body is the one scroll area');
      const rows = wizard.locator("[data-picked-value]");
      assert.ok(await rows.count() > 0, 'there are chosen options');
      // the resize relayout and the scroll finish on a frame of their own: scroll only once two reads a frame apart agree, and read both boxes after they agree again
      const stable = () => page.waitForFunction(() => new Promise((ok) => {
        const rect = () => { const b = document.querySelector('[data-wizard-body]'); const r = [...document.querySelectorAll('[data-picked-value]')].pop(); return b && r ? `${b.getBoundingClientRect().top}|${b.getBoundingClientRect().height}|${r.getBoundingClientRect().top}` : ''; };
        const first = rect();
        requestAnimationFrame(() => requestAnimationFrame(() => ok(first !== '' && first === rect())));
      }), null, { timeout: 10000, polling: 100 });
      await stable();
      await rows.last().evaluate((el) => el.scrollIntoView({ block: 'nearest' }));
      await stable();
      const last = await rows.last().boundingBox();
      const box = await body.boundingBox();
      assert.ok(last && last.y >= box.y - 1 && last.y + last.height <= box.y + box.height + 1,
        `after scrolling it into view the last chosen option is inside the body (row y=${last?.y}, body ${box.y}..${box.y + box.height})`);
      if (h < 600) assert.ok(await body.evaluate((el) => el.scrollHeight > el.clientHeight), 'a short window needs the scroll');
      const vibes = await wizard.locator('[data-vibes="mvp"] textarea').count();
      assert.equal(vibes, 1, 'the vibes box stays on the page');
    } finally {
      await ui.close();
    }
  });
}
