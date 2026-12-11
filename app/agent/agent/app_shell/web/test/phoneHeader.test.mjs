// REQ-110 / REQ-111 / REQ-506: at 390 px the header does not overflow and the avatar menu (the way to Settings, Dashboard and the tour) stays inside the viewport.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { appInfo, openApp, serveDist } from './harness.mjs';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

test('at 390 px the header fits, the avatar is tappable and its menu is inside the viewport', async () => {
  const info = { ...appInfo(), user: { name: 'A Very Long Display Name For The Header Overflow Check', email: 'someone@example.com' } };
  const { page, seen, context } = await openApp(browser, served.base, info, { width: 390, height: 844, hash: `#/${info.pages[0].id}/dashboard` });
  const button = page.locator('.top .av-b');
  await button.waitFor({ state: 'visible', timeout: 20000 });
  const head = await page.evaluate(() => { const t = document.querySelector('header.top'); return { scroll: t.scrollWidth, client: t.clientWidth }; });
  assert.ok(head.scroll <= head.client, `header.top scrollWidth ${head.scroll} > clientWidth ${head.client}`);
  const box = await button.boundingBox();
  assert.ok(box.width >= 40 && box.height >= 40, `avatar tap target ${box.width}x${box.height}`);
  assert.ok(box.x >= 0 && box.x + box.width <= 390, 'avatar button inside the viewport');
  await button.click();
  const menu = await page.locator('.av-menu').boundingBox();
  assert.ok(menu.x >= 0 && menu.x + menu.width <= 390 && menu.y >= 0 && menu.y + menu.height <= 844, `menu box ${JSON.stringify(menu)} outside 390x844`);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, 'page does not scroll sideways');
  assert.deepEqual(seen.errors, []);
  await context.close();
});

test('REQ-111: at 1280 px the use case title sits between the app name and the Genie switch, on one line', async () => {
  const info = appInfo();
  const { page, seen, context } = await openApp(browser, served.base, info, { width: 1280, height: 800, hash: `#/${info.pages[0].id}/dashboard` });
  await page.locator('.top .switch').waitFor({ state: 'visible', timeout: 20000 });
  const box = (sel) => page.locator(sel).first().boundingBox();
  const mark = await box('.top .mark');
  const title = await box('.top .switch');
  const genie = await box('.top .mode-b[data-mode="genie"]');
  assert.ok(mark.x + mark.width <= title.x + 1, `app name ${JSON.stringify(mark)} overlaps the use case title ${JSON.stringify(title)}`);
  assert.ok(title.x + title.width <= genie.x + 1, `use case title ${JSON.stringify(title)} overlaps the Genie switch ${JSON.stringify(genie)}`);
  const lines = await page.evaluate(() => { const b = document.querySelector('.top .switch-t b'); return Math.round(b.getBoundingClientRect().height / parseFloat(getComputedStyle(b).lineHeight)); });
  assert.equal(lines, 1, 'the use case title is one line');
  assert.deepEqual(seen.errors, []);
  await context.close();
});
