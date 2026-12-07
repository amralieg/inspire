// REQ-609: the "Value by kind" breakdown behind Why? lists Reviewed calculation, Provisional estimate and Total per currency, and only after Why? is opened.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { viteOptions, VITE_CACHE_DIR, TEST_HOST, freePort } from './uiSupport.mjs';
// sync Q-C22-5
import { chromium } from 'playwright';

let browser; let server;
test.after(async () => { if (browser) await browser.close(); if (server) await server.close(); });

test('REQ-609 value by kind: closed until Why?, then Reviewed calculation, Provisional estimate and Total rows per currency', async () => {
  server = await createServer({ ...viteOptions(VITE_CACHE_DIR), server: { port: await freePort(), host: TEST_HOST } }); await server.listen();
  browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await page.goto(`http://${TEST_HOST}:${server.config.server.port ?? server.httpServer.address().port}/test/ui/req609KindsHarness.html`);
  await page.waitForFunction(() => typeof window.showHeader === 'function');
  await page.evaluate(() => window.showHeader());
  assert.equal(await page.locator('[data-value-by-kind]').count(), 0, 'closed before Why?');
  await page.getByRole('button', { name: 'Why?' }).click();
  const rows = await page.locator('[data-value-by-kind] tbody tr').allInnerTexts();
  const flat = rows.map((r) => r.replace(/\s+/g, ' ').trim());
  assert.equal(flat.length, 5, flat.join(' | '));
  assert.match(flat[0], /^Reviewed calculation \(USD\) \$1M$/);
  assert.match(flat[1], /^Provisional estimate \(USD\) \$2M$/);
  assert.match(flat[2], /^Total \(USD\) \$3M$/);
  assert.match(flat[3], /^Provisional estimate \(EUR\)/);
  assert.match(flat[4], /^Total \(EUR\)/);
  assert.ok(!flat.some((r) => /^Reviewed calculation \(EUR\)/.test(r)), 'no row for a part the currency does not have');
});
