// REQ-610 D+E: the Overview table of every use case: sortable columns, search, Download Excel in the table's order.
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { viteOptions, VITE_CACHE_DIR, TEST_HOST } from './uiSupport.mjs';
// sync Q-C22-5
import { chromium } from 'playwright';

let browser; let server;
test.after(async () => { if (browser) await browser.close(); if (server) await server.close(); });
async function open() {
  if (!server) { server = await createServer({ ...viteOptions(VITE_CACHE_DIR), server: { port: 0, host: TEST_HOST } }); await server.listen(); }
  if (!browser) browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await page.goto(`http://${TEST_HOST}:${server.config.server.port ?? server.httpServer.address().port}/test/ui/req610Harness.html`);
  await page.waitForFunction(() => window.ready === true);
  return page;
}
const col = (page, i) => page.$$eval('tbody tr', (trs, n) => trs.map((tr) => tr.children[n].textContent.trim()), i);

test('REQ-610 D: five sortable columns, both directions, empty values last', async () => {
  const page = await open();
  assert.deepEqual(await page.$$eval('th', (t) => t.map((x) => x.getAttribute('aria-sort'))), ['none', 'none', 'none', 'none', 'none']);
  const cases = [['ID', 0, ['UC1', 'UC2', 'UC3'], ['UC3', 'UC2', 'UC1']], ['Domain', 1, ['Ops', 'Sales', ''], ['Sales', 'Ops', '']], ['Use case', 2, ['Alpha', 'Bravo', 'Charlie'], ['Charlie', 'Bravo', 'Alpha']],
    ['Inspire score', 3, ['5', '7', '9'], ['9', '7', '5']], ['Value per year', 4, ['100', '300', ''], ['300', '100', '']]];
  for (const [label, i, asc, desc] of cases) {
    await page.click(`th button:has-text("${label}")`);
    assert.equal(await page.$eval(`th:nth-child(${i + 1})`, (t) => t.getAttribute('aria-sort')), 'ascending', label);
    assert.deepEqual((await col(page, i)).map((x) => x.replace(/^AI1-/, '')), asc, `${label} asc`);
    await page.click(`th button:has-text("${label}")`);
    assert.equal(await page.$eval(`th:nth-child(${i + 1})`, (t) => t.getAttribute('aria-sort')), 'descending', label);
    assert.deepEqual((await col(page, i)).map((x) => x.replace(/^AI1-/, '')), desc, `${label} desc`);
  }
});

test('REQ-610 D: search filters rows; E: Download Excel hands over the rows in the table order', async () => {
  const page = await open();
  await page.fill('input[type=search]', 'bra');
  assert.deepEqual(await col(page, 2), ['Bravo']);
  await page.fill('input[type=search]', '');
  await page.click('th button:has-text("Inspire score")');
  await page.click('button:has-text("Download Excel")');
  assert.deepEqual(await page.evaluate(() => window.downloaded), ['AI1-UC3', 'AI1-UC1', 'AI1-UC2'].sort((a, b) => ({ 'AI1-UC3': 5, 'AI1-UC1': 9, 'AI1-UC2': 7 }[a] - { 'AI1-UC3': 5, 'AI1-UC1': 9, 'AI1-UC2': 7 }[b])));
});
