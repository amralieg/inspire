import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { DECIDE, appInfo, openApp, serveDist } from './harness.mjs';

let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(process.env.INSPIRE_CHROME ? { executablePath: process.env.INSPIRE_CHROME } : {}); });
after(async () => { await browser?.close(); served?.close(); });

const STILL = (p) => p.emulateMedia({ reducedMotion: 'reduce' });
const DASH = '#/n01_u05/dashboard';

// REQ-016: a tour button next to the user name that restarts the whole tour. REQ-506 moved it into the avatar menu; it is always there.
const openTour = async (page) => {
  await page.locator('[data-avatar-menu] button').first().click();
  const item = page.getByRole('menuitem', { name: 'Take the tour' });
  await item.waitFor({ state: 'visible' });
  assert.equal(await item.isEnabled(), true);
  await item.click();
  await page.waitForSelector('.tour-pop');
};

test('REQ-016 the tour entry beside the user name restarts the whole tour, even after a one-box help', async () => {
  const { page, context, seen } = await openApp(browser, served.base, appInfo(DECIDE, 1, {}), { watch: STILL, hash: DASH });
  assert.equal(await page.locator('header.top [data-avatar-menu]').count(), 1, 'the user menu is in the top bar');
  await page.locator('.main article.card[data-card] [data-section-help]').first().click();
  await page.waitForSelector('.tour-pop');
  assert.equal(await page.locator('.tour-step').textContent(), '1 / 1', 'a box help is one step');
  await page.keyboard.press('Escape');
  await page.waitForSelector('.tour', { state: 'detached' });
  await openTour(page);
  assert.equal(await page.locator('#tour-t').textContent(), 'What this App is for', 'the whole tour restarts at its first stop');
  const count = await page.locator('.tour-step').textContent();
  assert.match(count, /^1 \/ ([2-9]|\d\d)$/, `the whole tour has several stops, it said ${count}`);
  await page.keyboard.press('Escape');
  await page.waitForSelector('.tour', { state: 'detached' });
  assert.deepEqual(seen.errors, []);
  await context.close();
});
