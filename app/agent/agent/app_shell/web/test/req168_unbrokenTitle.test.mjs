import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { appInfo, openApp, resizeTo, serveDist } from './harness.mjs';

let served;
let browser;

before(async () => {
  served = await serveDist();
  browser = await chromium.launch();
});

after(async () => {
  await browser?.close();
  served?.close();
});

const TITLE = 'Passenger profiles that may belong to the same person across every loyalty progr';

for (const width of [600, 1280, 1440, 1920]) {
  test(`REQ-168: at ${width}px a long page title balances its lines and stays inside its header`, async () => {
    const { page, context } = await openApp(browser, served.base, appInfo({ title: 'Databricks Inspire Use Case Hub' }, 1, { title: TITLE }), { width, height: 800, hash: '#/n01_u05/dashboard' });
    try {
      await page.locator('.pg-h h1').waitFor({ timeout: 20000 });
      await resizeTo(page, width, 800);
      const m = await page.evaluate(() => {
        const h1 = document.querySelector('.pg-h h1');
        const box = h1.getBoundingClientRect();
        return { wrap: getComputedStyle(h1).textWrapStyle, over: h1.scrollWidth - h1.clientWidth, right: Math.round(box.right), headRight: Math.round(document.querySelector('.pg-h').getBoundingClientRect().right) };
      });
      assert.equal(m.wrap, 'balance', `the title wraps as "${m.wrap}", so a line can end on one lonely word or letter`);
      assert.ok(m.over <= 1 && m.right <= m.headRight + 1, `the title runs past its header: ${JSON.stringify(m)}`);
    } finally {
      await context.close();
    }
  });
}
