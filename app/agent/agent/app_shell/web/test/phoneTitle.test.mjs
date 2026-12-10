// REQ-168 / REQ-506 / D-C52-14: at 390 px the use-case title in the header switcher keeps room to read (not 0 px wide), on the screen and with Ask (Genie) open.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { appInfo, openApp, serveDist } from './harness.mjs';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

test('REQ-168: at 390 px the switcher title is wider than two letters and one line, on screen and with Ask open', async () => {
  const { page, context } = await openApp(browser, served.base, appInfo(), { width: 390, height: 844 });
  const title = () => page.evaluate(() => { const b = document.querySelector('[data-switcher] .switch-t b'); const r = b.getBoundingClientRect(); const top = document.querySelector('header.top'); return { w: r.width, h: r.height, fs: parseFloat(getComputedStyle(b).fontSize), over: top.scrollWidth > top.clientWidth }; });
  for (const mode of ['screen', 'genie']) {
    await page.locator(`[data-mode=${mode}]`).click();
    await page.waitForTimeout(800);
    const g = await title();
    assert.ok(g.w > g.fs * 2, `${mode}: title only ${Math.round(g.w)} px wide`);
    assert.ok(g.h <= g.fs * 2.2, `${mode}: title wraps (${Math.round(g.h)} px high)`);
    assert.equal(g.over, false, `${mode}: header overflows`);
  }
  await context.close();
});
