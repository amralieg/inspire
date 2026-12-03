// c21_ui5: value#6 (Keep stays outlined), implement#6 (use case name once in the sample), proposal#24 (Advanced tabs: icon + label, same height).
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { viteOptions, VITE_CACHE_DIR, TEST_HOST, freePort } from './uiSupport.mjs';
// sync Q-C22-5
import { chromium } from 'playwright';

let server;
let browser;
test.after(async () => { if (browser) await browser.close(); if (server) await server.close(); });

async function open(what, look) {
  if (!server) { server = await createServer({ ...viteOptions(VITE_CACHE_DIR), server: { port: await freePort(), host: TEST_HOST } }); await server.listen(); }
  if (!browser) browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await page.goto(`http://${TEST_HOST}:${server.config.server.port ?? server.httpServer.address().port}/test/ui/c22Ui5Harness.html`);
  await page.waitForFunction(() => typeof window.show === 'function');
  await page.evaluate(([w, l]) => window.show(w, l), [what, look]);
  return page;
}

test('value#6: the picked Keep card is outlined, not filled; the section has no filled button', async () => {
  const page = await open('measure');
  try {
    const keep = page.locator('[data-option-card="keep"]');
    await keep.waitFor();
    const [bg, btns] = await Promise.all([
      keep.evaluate((el) => getComputedStyle(el).backgroundColor),
      page.locator('[data-measure-settings] button').evaluateAll((els) => els.map((el) => getComputedStyle(el).backgroundColor)),
    ]);
    const solid = await page.evaluate(() => { const d = document.createElement('i'); d.className = 'bg-primary-solid'; document.body.append(d); return getComputedStyle(d).backgroundColor; });
    assert.notEqual(bg, solid, 'Keep is not the filled primary colour');
    for (const c of btns) assert.notEqual(c, solid, 'no filled primary button in the measure settings');
  } finally { await page.close(); }
});

test('implement#6: the use case name shows once inside the sample app page (no repeated preview title)', async () => {
  for (const look of [{ layout: 'sidebar' }, { layout: 'home' }, { layout: 'top' }, { style: 'c' }]) {
    const page = await open('sample', look);
    try {
      await page.locator('[data-app-sample]').waitFor();
      const text = await page.locator('[data-app-sample]').innerText();
      const n = text.split('Predict churn').length - 1;
      assert.ok(n <= 1, `${JSON.stringify(look)}: "Predict churn" appears ${n} times in the sample, expected at most once`);
    } finally { await page.close(); }
  }
});

test('proposal#24: Advanced tabs are icon + label, all the same height', async () => {
  const page = await open('advanced');
  try {
    await page.locator('[data-wiz-advanced] summary').click();
    const tabs = page.locator('[data-wiz-advanced] button[aria-pressed]');
    assert.equal(await tabs.count(), 2);
    const heights = [];
    for (let i = 0; i < 2; i++) {
      const t = tabs.nth(i);
      assert.equal(await t.locator('svg').count() >= 1, true, `tab ${i} has an icon`);
      assert.ok((await t.innerText()).trim().length > 0, `tab ${i} has a label`);
      heights.push((await t.boundingBox()).height);
    }
    assert.equal(heights[0], heights[1], 'same height');
    assert.ok(heights[0] >= 24, 'target 24px or more');
  } finally { await page.close(); }
});
