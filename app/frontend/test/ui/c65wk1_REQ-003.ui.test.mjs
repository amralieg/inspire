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
      // both boxes in one page task: a footer note that lands between two separate reads shrinks the body after the row was read (the row read at 317 against a body bottom of 283 that the later compensation had already moved the row away from)
      const { last, box } = await page.evaluate(() => {
        const pick = (el) => { const r = el.getBoundingClientRect(); return { y: r.y, height: r.height }; };
        const rowEls = document.querySelectorAll('[data-picked-value]');
        return { last: pick(rowEls[rowEls.length - 1]), box: pick(document.querySelector('[data-wizard-body]')) };
      });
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

// REQ-1454: a note that lands in the footer after the scroll (the plan or an access check answers late on a slow runner) shrinks the body by its height;
// the last chosen option the person scrolled to must stay inside the body.
test('REQ-003: a note that lands in the footer after the scroll leaves the last chosen option inside the body', async () => {
  const ui = await openUi('implement', STUDIO_STATE);
  const { page } = ui;
  try {
    await page.locator('[data-asset-tiles]').waitFor({ timeout: 20000 });
    const wizard = await openSettings(page);
    await goToStep(page, 'Review & build');
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.waitForTimeout(300);
    const rows = wizard.locator('[data-picked-value]');
    await rows.last().evaluate((el) => el.scrollIntoView({ block: 'nearest' }));
    await page.waitForTimeout(300);
    await wizard.locator('footer').evaluate((el) => {
      const note = document.createElement('p');
      note.setAttribute('data-late-note', '');
      note.style.cssText = 'height:58px;margin:0';
      el.prepend(note);
    });
    await page.waitForFunction(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok(true)))));
    const last = await rows.last().boundingBox();
    const box = await wizard.locator('[data-wizard-body]').boundingBox();
    assert.ok(last && last.y >= box.y - 1 && last.y + last.height <= box.y + box.height + 1,
      `a late footer note leaves the last chosen option inside the body (row y=${last?.y}, body ${box.y}..${box.y + box.height})`);
  } finally {
    await ui.close();
  }
});

// REQ-1454 root cause: the wizard shows a loading cover first, so the body does not exist when the effect that watches its height first runs.
// The watch must be attached to the real body once it shows; a footer note that lands with no render in between was otherwise never followed.
test('REQ-003: the wizard body is watched for a height change once the use case has loaded', async () => {
  const ui = await openUi('implement', STUDIO_STATE);
  const { page } = ui;
  try {
    await page.locator('[data-asset-tiles]').waitFor({ timeout: 20000 });
    await page.evaluate(() => {
      window.__watched = [];
      const observe = ResizeObserver.prototype.observe;
      ResizeObserver.prototype.observe = function watch(target, ...rest) { window.__watched.push(target); return observe.call(this, target, ...rest); };
    });
    const wizard = await openSettings(page);
    await goToStep(page, 'Review & build');
    await wizard.locator('[data-wizard-body]').waitFor();
    const watched = await page.evaluate(() => window.__watched.some((el) => el.isConnected && el.hasAttribute('data-wizard-body')));
    assert.ok(watched, 'the connected wizard body has a resize watch');
  } finally {
    await ui.close();
  }
});
