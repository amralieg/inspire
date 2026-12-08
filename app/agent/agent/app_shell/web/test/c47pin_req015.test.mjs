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

// REQ-015: a tiny ? on every section; clicking it shows that section's own tour.
test('REQ-015 every box on the dashboard has a ?, and clicking it walks that box alone', async () => {
  const { page, context, seen } = await openApp(browser, served.base, appInfo(DECIDE, 1, {}), { watch: STILL, hash: DASH });
  await page.waitForSelector('.main .card', { state: 'visible', timeout: 20000 });
  const cards = await page.evaluate(() => [...document.querySelectorAll('.main article.card[data-card]')]
    .filter((el) => el.getBoundingClientRect().width > 0)
    .map((el) => ({ title: el.querySelector('h2')?.textContent || '', help: !!el.querySelector(':scope > header.card-h [data-section-help]') })));
  assert.ok(cards.length > 0, 'the dashboard shows at least one box');
  assert.deepEqual(cards.filter((c) => !c.help).map((c) => c.title), [], 'boxes without a ?');
  const first = page.locator('.main article.card[data-card]').first();
  await first.locator('[data-section-help]').click();
  await page.waitForSelector('.tour-pop');
  assert.equal(await page.locator('#tour-t').textContent(), cards[0].title, "the ? shows that box's own help");
  assert.equal(await page.locator('.tour-step').textContent(), '1 / 1');
  assert.deepEqual(seen.errors, []);
  await context.close();
});
