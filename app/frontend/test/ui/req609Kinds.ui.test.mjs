// REQ-C47-CUJ-B-BUG-02 (B12 Why? table never shows a bare $0 provisional row) is covered by the B12 test below.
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

// CUJ-B B12 (REQ-609): a finished run with only reviewed calculations has a Total and no provisional estimate: no "Provisional estimate (USD) $0" row.
// The server sends estimated: 0 for every currency, so a zero kind row is dropped; the Total row stays.
test('C47-CUJ-B-BUG-02, B12 value by kind: a run with no provisional estimate shows no Provisional $0 row, and a run with none reviewed no Reviewed $0 row', async () => {
  if (browser) await browser.close(); if (server) await server.close();
  server = await createServer({ ...viteOptions(VITE_CACHE_DIR), server: { port: await freePort(), host: TEST_HOST } }); await server.listen();
  browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await page.goto(`http://${TEST_HOST}:${server.config.server.port ?? server.httpServer.address().port}/test/ui/req609KindsHarness.html`);
  await page.waitForFunction(() => typeof window.showHeader === 'function');
  const rowsFor = async (totals, nc, ne) => {
    await page.evaluate(([t, c, e]) => window.showHeader({ totals: t, n_calculated: c, n_estimated: e, n: c + e }), [totals, nc, ne]);
    const why = page.getByRole('button', { name: 'Why?' });
    if ((await why.getAttribute('aria-expanded')) !== 'true') await why.click();
    return (await page.locator('[data-value-by-kind] tbody tr').allInnerTexts()).map((r) => r.replace(/\s+/g, ' ').trim());
  };
  assert.deepEqual(await rowsFor([{ currency: 'USD', amount: 37800000, calculated: 37800000, estimated: 0 }], 5, 0), ['Reviewed calculation (USD) $37.8M', 'Total (USD) $37.8M']);
  assert.deepEqual(await rowsFor([{ currency: 'USD', amount: 250000, calculated: 0, estimated: 250000 }], 0, 3), ['Provisional estimate (USD) $250K', 'Total (USD) $250K']);
});
