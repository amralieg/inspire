import test from 'node:test';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
test.after(closeBrowser);
test('diag', async () => {
  const ui = await openUi('results', REVIEW_STATE);
  await ui.page.setViewportSize({ width: 1440, height: 900 });
  await ui.page.locator('[data-use-case-no="N01-U01"]').waitFor({ timeout: 20000 });
  await ui.page.waitForTimeout(1500);
  const out = await ui.page.locator('[data-use-case-row]').evaluateAll((rows) => rows.slice(0, 3).map((row) => ({
    h: row.getBoundingClientRect().height,
    kids: [...row.children].map((c) => Math.round(c.getBoundingClientRect().height) + ':' + Math.round(c.getBoundingClientRect().width)),
    controls: [...row.querySelectorAll('button, a[href], input:not([type="hidden"]), select, textarea, [role="button"]')].map((e) => e.tagName + '|' + (e.getAttribute('aria-label') || e.innerText || e.title || '').replace(/\s+/g, ' ').slice(0, 40) + '|' + Math.round(e.getBoundingClientRect().height)),
  })));
  console.log('DIAG ' + JSON.stringify(out));
  await ui.close();
});
