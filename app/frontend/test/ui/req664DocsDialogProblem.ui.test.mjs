// REQ-664: a problem raised when Generate is pressed shows inside the Generate documents dialog (which stays open), not in a banner behind it.
// The dialog is mounted on its own with a raw folder that has an empty user segment (/Users//...): it is refused in the dialog with a plain message and no save call.
// (Through ResultsPage the folder is normalised by workspaceLinks.normalizeDatabricksFsPath, so this guard is defence in depth for any caller passing a raw folder.)
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { viteOptions, VITE_CACHE_DIR, TEST_HOST, freePort } from './uiSupport.mjs';

let browser;
let server;
test.after(async () => { if (browser) await browser.close(); if (server) await server.close(); });

test('REQ-664: an empty user segment in the Documents folder is shown inside the dialog and nothing is saved', async () => {
  server = await createServer({ ...viteOptions(VITE_CACHE_DIR), server: { port: await freePort(), host: TEST_HOST } });
  await server.listen();
  browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  page.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await page.goto(`http://${TEST_HOST}:${server.config.server.port ?? server.httpServer.address().port}/test/ui/req664DocsDialogHarness.html`, { timeout: 180000 });
  await page.waitForFunction(() => typeof window.show === 'function');
  await page.evaluate(() => window.show('/Users//Inspire/docs'));
  const dialog = page.getByRole('dialog', { name: /Generate documents/ });
  await dialog.waitFor();
  for (let i = 0; i < 9 && (await dialog.getByRole('button', { name: /^Next/ }).count()); i += 1) await dialog.getByRole('button', { name: /^Next/ }).click();
  await dialog.getByRole('button', { name: /Generate \d+ files?$/ }).click();
  const alert = dialog.locator('[data-docs-problem]');
  await alert.waitFor({ timeout: 10000 });
  assert.match(await alert.innerText(), /empty part/);
  assert.equal(await page.evaluate(() => window.saves.length), 0);
  await page.close();
});
