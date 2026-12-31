// REQ-608 lane 1: the two shared parts (fixed-size DrawerShell, icon OptionCards) plus the lane's findings.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { viteOptions, VITE_CACHE_DIR, TEST_HOST, freePort } from './uiSupport.mjs';
// sync Q-C22-5
import { chromium } from 'playwright';

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
let browser;
test.after(async () => { if (browser) await browser.close(); if (server) await server.close(); });

let server;
async function open(width = 1280, height = 800) {
  if (!server) { server = await createServer({ ...viteOptions(VITE_CACHE_DIR), server: { port: await freePort(), host: TEST_HOST } }); await server.listen(); }
  if (!browser) browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await page.goto(`http://${TEST_HOST}:${server.config.server.port ?? server.httpServer.address().port}/test/ui/req608Lane1Harness.html`);
  await page.waitForFunction(() => typeof window.show === 'function');
  return page;
}

test('F1 DrawerShell fixed (REQ-328 98vh): constant size and footer across short and long bodies; only the body scrolls', async () => {
  const page = await open();
  const measure = () => page.evaluate(() => {
    const el = document.querySelector('[role="dialog"]'); const d = { width: el.offsetWidth, height: el.offsetHeight, top: el.offsetTop };
    const nb = [...document.querySelectorAll('button')].find((b) => b.textContent === 'Next'); const f = { top: nb.offsetTop };
    const body = document.querySelector('[role="dialog"] .overflow-y-auto');
    return { w: d.width, h: d.height, top: d.top, footer: f.top, scrolls: body.scrollHeight > body.clientHeight };
  });
  await page.evaluate(() => window.show(1)); const a = await measure();
  await page.evaluate(() => window.show(40)); const b = await measure();
  assert.equal(a.h, Math.round(800 * 0.98)); assert.equal(a.w, Math.round(1280 * 0.94));
  assert.deepEqual([a.w, a.h, a.top, a.footer], [b.w, b.h, b.top, b.footer]);
  assert.equal(a.scrolls, false); assert.equal(b.scrolls, true);
  await page.close();
});

test('B5 OptionCards: icon, bold label, radio semantics, keyboard, 24px+ targets', async () => {
  const page = await open();
  await page.evaluate(() => window.show(1));
  const cards = page.locator('[role="radiogroup"][aria-label="Pick"] [role="radio"]');
  assert.equal(await cards.count(), 3);
  assert.equal(await page.locator('[role="radio"] svg').count(), 3);
  assert.equal(await page.locator('[role="radio"] span.font-bold').count(), 3);
  assert.deepEqual(await cards.evaluateAll((l) => l.map((e) => e.getAttribute('aria-checked'))), ['false', 'false', 'false']);
  assert.ok((await cards.first().boundingBox()).height >= 24);
  await cards.first().focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await cards.nth(1).getAttribute('aria-checked'), 'true');
  assert.equal(await cards.nth(1).evaluate((e) => document.activeElement === e), true);
  assert.equal(await page.locator('[data-option-check]').count(), 1);
  assert.deepEqual(await cards.evaluateAll((l) => l.map((e) => e.tabIndex)), [-1, 0, -1]);
  await page.close();
});
