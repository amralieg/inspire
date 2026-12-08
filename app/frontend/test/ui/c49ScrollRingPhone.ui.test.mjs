// WS-CUJ-C F12 / REQ-511 (Review): on a 390 px phone the scroll progress ring must not sit over row text or buttons.
// Phone: the ring is not rendered (or is not hit-testable over content). Desktop: the ring stays.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { mountReview } from './req512Support.mjs';

test.after(closeBrowser);

async function scrolledReview(width, height) {
  const ui = await openUi('app', REVIEW_STATE, '', { mount: mountReview });
  const { page } = ui;
  await page.setViewportSize({ width, height });
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => { window.location.hash = '#/review/42'; });
  await page.locator('[data-use-case-row]').first().waitFor({ timeout: 20000 });
  // Pad the page so it scrolls well past 2% whatever the fixture size is; no timer, the scroll event is dispatched.
  await page.evaluate(() => { const pad = document.createElement('div'); pad.style.height = '4000px'; document.body.appendChild(pad); window.scrollTo(0, 1500); window.dispatchEvent(new Event('scroll')); });
  return ui;
}
const ringOf = (page) => page.locator('.scroll-progress-ring').locator('xpath=..');

test('F12: at 390x844 the scroll progress ring does not cover or intercept anything on the Review', async () => {
  const ui = await scrolledReview(390, 844);
  try {
    const ring = ringOf(ui.page);
    const box = await ring.boundingBox().catch(() => null);
    const shown = box !== null && await ring.isVisible();
    if (shown) {
      const hit = await ui.page.evaluate(({ x, y }) => { const el = document.elementFromPoint(x, y); return el ? Boolean(el.closest('.scroll-progress-ring') || el.closest('[title$="%"]')) : false; }, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
      assert.equal(hit, false, 'the ring is on top of content at its centre');
    }
    assert.equal(shown, false, 'the ring is not shown on a phone');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});

test('F12: at 1440x900 the scroll progress ring is still shown at the bottom right', async () => {
  const ui = await scrolledReview(1440, 900);
  try {
    const ring = ringOf(ui.page);
    await ring.waitFor({ state: 'visible', timeout: 10000 });
    const box = await ring.boundingBox();
    assert.ok(box.x + box.width > 1440 - 60 && box.y + box.height > 900 - 60, 'ring sits at the bottom right');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
