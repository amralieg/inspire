// REQ-611 A, C and REQ-610 B (REQ-608 lane 6): Discovery effort saved, Avg Inspire score in the counts row.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createServer } from 'vite';
import { viteOptions, VITE_CACHE_DIR, TEST_HOST, freePort } from './uiSupport.mjs';
// sync Q-C22-5
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
let browser; let server;
test.after(async () => { if (browser) await browser.close(); if (server) await server.close(); });
async function open(fn, arg) {
  if (!server) { server = await createServer({ ...viteOptions(VITE_CACHE_DIR), server: { port: await freePort(), host: TEST_HOST } }); await server.listen(); }
  if (!browser) browser = await chromium.launch();
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  page.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await page.goto(`http://${TEST_HOST}:${server.config.server.port ?? server.httpServer.address().port}/test/ui/req611S6Harness.html`);
  await page.waitForFunction(() => typeof window.showHeader === 'function');
  await page.evaluate(fn, arg);
  return page;
}
const card = (page, name) => page.locator(`[aria-label="${name}"]`);

test('REQ-780: the Results header shows no ROI card, no sums and no ROI text', async () => {
  const page = await open(() => window.showHeader());
  assert.equal(await page.locator('[data-run-roi], [data-roi], [data-roi-sums]').count(), 0);
  assert.doesNotMatch(await page.locator('body').innerText(), /\bROI\b/);
  await page.close();
});

test('REQ-611 A: the card reads "Discovery effort saved", no user-facing "Consultant" text', async () => {
  const page = await open(() => window.showHeader());
  assert.equal(await card(page, 'Discovery effort saved').count(), 1);
  assert.doesNotMatch(await page.locator('body').innerText(), /onsultant/);
  await page.getByRole('button', { name: 'Why?' }).click();
  assert.doesNotMatch(await page.locator('body').innerText(), /onsultant/);
  await page.close();
});

test('REQ-610 B + REQ-609: counts row is Use cases, Avg Inspire score, Value calculated, MVPs live; two equal cards', async () => {
  const page = await open(() => window.showHeader());
  const labels = await page.locator('[data-run-stat] dt').allInnerTexts();
  assert.deepEqual(labels.map((l) => l.toUpperCase()), ['USE CASES', 'AVG GO/INSPIRE SCORE', 'VALUE CALCULATED', 'MVPS LIVE']);
  const w = await page.evaluate(() => ['Business value at stake', 'Discovery effort saved'].map((n) => Math.round(document.querySelector(`[aria-label="${n}"]`).getBoundingClientRect().width)));
  assert.ok(w[0] > 100 && Math.max(...w) - Math.min(...w) <= 1, `equal widths ${w}`);
  await page.close();
});

test('REQ-610 B: the header takes the page avgInspireScore, no second calculation', () => {
  const src = fs.readFileSync(path.join(here, '../../src/pages/ResultsPage.jsx'), 'utf8');
  assert.match(src, /\['Avg go\/inspire score'.*avgInspireScore/);
  assert.match(src, /avgInspireScore = runAverageScore\(/);
  assert.doesNotMatch(src, /_scoreSum/);
});

test('REQ-610 D: every sortable column header is a button with data-sort-head, aria-sort and the toggle', () => {
  const src = fs.readFileSync(path.join(here, '../../src/pages/ResultsPage.jsx'), 'utf8');
  assert.ok((src.match(/data-sort-head=\{\w+\} aria-sort=\{ariaSortOf\(\w+\)\} onClick=\{\(\) => toggleColSort\(\w+\)\}/g) || []).length >= 2, 'both header kinds are sortable buttons');
});

test('RC11KF-K11-01: header and Overview read one MVPs-live count (use cases, not versions); loading is not 0', async () => {
  await (await open(() => 0)).close();
  const { implementState, mvpCounts, mvpsLiveCount } = await server.ssrLoadModule('/src/lib/implementWizard.js');
  const states = [
    implementState({ status: 'ready', spec_version: 2, live_version: 1 }), // two versions, one use case
    implementState({ status: 'ready', spec_version: 1 }),
    implementState({ status: 'ready_with_warnings', spec_version: 1 }),
  ];
  assert.equal(mvpCounts(states).live, 3);
  assert.equal(mvpsLiveCount(states), mvpCounts(states).live);
  assert.equal(mvpsLiveCount(states, false), null);
  const src = fs.readFileSync(path.join(here, '../../src/pages/ResultsPage.jsx'), 'utf8');
  assert.doesNotMatch(src, /selectedFigures\?\.mvps_live/);
});
