// C47-CUJ-B-BUG-02 (D-C47-06, REQ-448): the run header's Why? table never shows a bare $0 for provisional estimates that exist, and its
// rows add up to the header total. Fail-pre (ffd03fb1): the rows were run.totals as sent: "Provisional estimate (USD) $0", no not-counted row.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { viteOptions, VITE_CACHE_DIR, TEST_HOST, freePort } from './uiSupport.mjs';
import { chromium } from 'playwright';

let browser; let server;
test.after(async () => { if (browser) await browser.close(); if (server) await server.close(); });

test('C47-CUJ-B-BUG-02: all provisional estimates outside the range: Provisional names their sum, a Not counted row takes it out, Total unchanged', async () => {
  server = await createServer({ ...viteOptions(VITE_CACHE_DIR), server: { port: await freePort(), host: TEST_HOST } }); await server.listen();
  browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await page.goto(`http://${TEST_HOST}:${server.config.server.port ?? server.httpServer.address().port}/test/ui/req609KindsHarness.html`);
  await page.waitForFunction(() => typeof window.showHeader === 'function');
  await page.evaluate(() => window.showHeader({ totals: [{ currency: 'USD', amount: 18300, calculated: 18300, estimated: 0 }], excluded: [{ currency: 'USD', amount: 9900, n: 7 }], n_calculated: 2, n_estimated: 7, n: 9 }));
  await page.getByRole('button', { name: 'Why?' }).click();
  const flat = (await page.locator('[data-value-by-kind] tbody tr').allInnerTexts()).map((r) => r.replace(/\s+/g, ' ').trim());
  assert.deepEqual(flat, ['Reviewed calculation (USD) $18.3K', 'Provisional estimate (USD) $9.9K', 'Not counted: 7 outside $100K to $100M (USD) -$9.9K', 'Total (USD) $18.3K'], flat.join(' | '));
  assert.ok(!flat.some((r) => /\$0$/.test(r)), 'no bare $0 row');
});
