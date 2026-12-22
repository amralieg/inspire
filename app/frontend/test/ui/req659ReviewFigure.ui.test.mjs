// REQ-659 (Amr, 2 Dec: "in review why discovery cost is not clicable"): on Review (RunHeader) the discovery cost FIGURE opens its hours breakdown.
// The same assertions run on the real RunHeader (must keep) and on RunHeader with the figure's click handler removed in memory by a vite transform (must fail); no file is written.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { viteOptions, TEST_HOST, freePort } from './uiSupport.mjs';

const servers = [];
let browser;
test.after(async () => { if (browser) await browser.close(); for (const s of servers) await s.close(); });

const FIGURE_HANDLER = 'aria-label="Discovery cost: show the hours" onClick={() => setOpen(!open)}';
const withoutFigureClick = { name: 'req659-planted-figure-without-click', enforce: 'pre', transform(code, id) {
  if (!id.split('?')[0].endsWith('/components/results/RunHeader.jsx')) return null;
  assert.ok(code.includes(FIGURE_HANDLER), 'the planted mutation found the figure handler');
  return code.replace(FIGURE_HANDLER, 'aria-label="Discovery cost: show the hours"');
} };

async function reviewPage(plugins = []) {
  const cacheDir = fs.mkdtempSync(path.join(os.tmpdir(), 'inspire-659-vite-'));
  const server = await createServer({ ...viteOptions(cacheDir), plugins, server: { port: await freePort(), host: TEST_HOST } });
  await server.listen();
  servers.push(server);
  browser ||= await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await page.goto(`http://${TEST_HOST}:${server.config.server.port ?? server.httpServer.address().port}/test/ui/req608Lane6Harness.html`);
  await page.waitForFunction(() => typeof window.showHeader === 'function');
  await page.evaluate(() => { localStorage.clear(); window.showHeader(); });
  return page;
}

// Click the figure itself (not the See the hours link): the breakdown opens in the card, a second click closes it.
async function figureOpensHours(page) {
  const card = page.locator('[aria-label="Discovery effort saved"]');
  const figure = card.locator('button[data-consultant-open]');
  assert.equal(await figure.count(), 1, 'the figure is a button');
  assert.equal(await figure.getAttribute('aria-expanded'), 'false');
  await figure.click();
  assert.equal(await figure.getAttribute('aria-expanded'), 'true', 'a click on the figure opens the hours');
  assert.ok(await card.locator('[data-consultant-hours]').isVisible(), 'the breakdown shows in the card');
  await figure.click();
  assert.equal(await card.locator('[data-consultant-hours]').count(), 0, 'a second click closes it');
}

test('REQ-659 must-keep: on Review, a click on the discovery cost figure opens and closes its hours', async () => {
  const page = await reviewPage();
  try { await figureOpensHours(page); } finally { await page.close(); }
});

test('REQ-659 must-fail: the same assertions fail when the Review figure has no click handler', async () => {
  const page = await reviewPage([withoutFigureClick]);
  try { await assert.rejects(() => figureOpensHours(page), /opens the hours/); } finally { await page.close(); }
});
