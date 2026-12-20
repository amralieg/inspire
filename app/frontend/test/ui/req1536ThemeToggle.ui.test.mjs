// REQ-1536 (Amr: "dark/light theme not working any more"): on the BUILT App the header toggle flips the html theme class and the page
// background, every main page follows, and the choice survives a reload.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { TEST_HOST } from './uiSupport.mjs';

const frontend = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIST = path.join(frontend, 'dist');
const express = createRequire(path.join(frontend, '..', 'backend', 'package.json'))('express');
const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const TOGGLE = 'header button[title^="Switch to"]';

async function serve(dir) {
  const app = express();
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({ showcases: [] }));
  app.use('/api', (_req, res) => res.status(404).json({ error: 'not in this test' }));
  app.use(express.static(dir));
  app.get('/{*rest}', (_req, res) => res.sendFile(path.join(dir, 'index.html')));
  const server = await new Promise((resolve) => { const s = app.listen(0, TEST_HOST, () => resolve(s)); });
  return { base: `http://${TEST_HOST}:${server.address().port}`, close: () => new Promise((r) => server.close(r)) };
}

const state = async (page) => {
  await page.waitForTimeout(450); // body background-color transitions 0.25s
  return page.evaluate(() => ({ dark: document.documentElement.classList.contains('dark'), bg: getComputedStyle(document.body).backgroundColor, saved: localStorage.getItem('inspire_theme') }));
};

test('REQ-1536 the toggle flips the html theme and the body background on every main page and survives a reload', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'inspire-dist-'));
  fs.cpSync(DIST, dir, { recursive: true });
  const site = await serve(dir);
  const browser = await chromium.launch();
  try {
    const page = await (await browser.newContext({ colorScheme: 'light' })).newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${site.base}/`);
    await page.getByRole('button', { name: 'Get Started' }).first().click();
    await page.locator(TOGGLE).waitFor({ timeout: 15000 });
    const light = await state(page);
    assert.equal(light.dark, false, 'starts light');
    await page.locator(TOGGLE).click();
    const dark = await state(page);
    assert.equal(dark.dark, true, 'html has .dark after the click');
    assert.notEqual(dark.bg, light.bg, `body background changed: ${light.bg} -> ${dark.bg}`);
    assert.equal(dark.saved, 'dark');
    for (const route of ['#/launch', '#/monitor', '#/review', '#/value', '#/run', '#/']) {
      await page.evaluate((h) => { window.location.hash = h; }, route);
      const s = await state(page);
      assert.equal(s.dark, true, `${route} stays dark`);
      assert.equal(s.bg, dark.bg, `${route} body background is the dark one`);
    }
    await page.reload();
    await page.locator(TOGGLE).waitFor({ timeout: 15000 });
    const again = await state(page);
    assert.equal(again.dark, true, 'dark survives a reload');
    assert.equal(again.bg, dark.bg, 'dark background survives a reload');
    await page.locator(TOGGLE).click();
    const back = await state(page);
    assert.equal(back.dark, false, 'light again');
    assert.equal(back.bg, light.bg, 'light background returns');
    await page.reload();
    await page.locator(TOGGLE).waitFor({ timeout: 15000 });
    assert.equal((await state(page)).dark, false, 'light survives a reload');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
    await site.close();
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
