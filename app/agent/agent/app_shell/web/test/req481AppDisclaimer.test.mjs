import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { appInfo, openApp, serveDist, pageData } from './harness.mjs';

const { full } = JSON.parse(readFileSync(new URL('../../../../../backend/lib/valueDisclaimer.json', import.meta.url), 'utf8'));
let served;
let browser;
before(async () => { served = await serveDist(); browser = await chromium.launch(); });
after(async () => { await browser?.close(); served?.close(); });

async function footers(routes = {}) {
  const info = appInfo({});
  const { page, context } = await openApp(browser, served.base, info, { hash: `#/${info.pages[0].id}/dashboard`, routes });
  try {
    await page.locator('[data-page-section]').first().waitFor({ timeout: 20000 });
    await page.waitForTimeout(1000);
    return await page.locator('[data-value-footer]').allInnerTexts();
  } finally { await context.close(); }
}

test('REQ-481 App: a page that shows a currency value carries the full disclaimer in its footer', async () => {
  const seen = await footers();
  assert.equal(seen.length, 1, 'one footer');
  assert.equal(seen[0].trim(), full);
});

test('REQ-481 App must-keep: a page whose value is not recorded shows no disclaimer footer', async () => {
  const data = pageData({});
  data.kpis = { ...data.kpis, total_loss: { now: null, before: null } };
  assert.deepEqual(await footers({ page: ({ json }) => json(200, data) }), []);
});
