// C47-CUJ-B-BUG-02 (D-C47-06, REQ-448): the run header's Why? table never shows a bare $0 for provisional estimates that exist, and its
// rows add up to the header total. Fail-pre (ffd03fb1): the rows were run.totals as sent: "Provisional estimate (USD) $0", no not-counted row.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { viteOptions, VITE_CACHE_DIR, TEST_HOST, freePort } from './uiSupport.mjs';
import { chromium } from 'playwright';

let browser; let server;
test.after(async () => { if (browser) await browser.close(); if (server) await server.close(); });

test('C47-CUJ-B-BUG-02: every provisional estimate left out (shared or outside the range): Provisional names their sum, a row per reason takes it out, Total unchanged', async () => {
  server = await createServer({ ...viteOptions(VITE_CACHE_DIR), server: { port: await freePort(), host: TEST_HOST } }); await server.listen();
  browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await page.goto(`http://${TEST_HOST}:${server.config.server.port ?? server.httpServer.address().port}/test/ui/req609KindsHarness.html`);
  await page.waitForFunction(() => typeof window.showHeader === 'function');
  await page.evaluate(() => window.showHeader({ totals: [{ currency: 'USD', amount: 8000000, calculated: 8000000, estimated: 0 }], n_calculated: 4, n_estimated: 3, n: 10, n_shared: 3, excluded: [{ currency: 'USD', amount: 17000, n: 2 }], not_counted: [{ currency: 'USD', status: 'estimated', reason: 'outside', amount: 17000, n: 2 }, { currency: 'USD', status: 'estimated', reason: 'shared', amount: 200000, n: 1 }, { currency: 'USD', status: 'calculated', reason: 'shared', amount: 1200000, n: 2 }] }));
  await page.getByRole('button', { name: 'Why?' }).click();
  const flat = (await page.locator('[data-value-by-kind] tbody tr').allInnerTexts()).map((r) => r.replace(/\s+/g, ' ').trim());
  assert.deepEqual(flat, ['Reviewed calculation (USD) $9.2M', 'Provisional estimate (USD) $217K', 'Not counted: 2 outside $100K to $100M (USD) -$17K', 'Counted once: 3 shared (USD) -$1.4M', 'Total (USD) $8M'], flat.join(' | '));
  assert.ok(!flat.some((r) => /\$0$/.test(r)), 'no bare $0 row');
});
