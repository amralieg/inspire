// REQ-611 A, C and REQ-610 B (REQ-608 lane 6): Discovery effort saved, Expected ROI over meets-bar use cases, Avg Inspire score in the counts row.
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

test('REQ-611 C: run ROI is the weighted sum, never the mean of ratios; costless and non-meets-bar use cases are left out and counted', async () => {
  const page = await open(() => window.showHeader(window.sample()));
  const r = await page.evaluate(() => window.sample());
  assert.equal(r.value, 1300); assert.equal(r.cost, 1000); assert.equal(r.roi, 0.3); // (1300-1000)/1000; the mean of 2.0 and 0.11 would be 1.06
  assert.equal(r.costed, 2); assert.equal(r.total, 3); assert.equal(r.left_out, 1); // id 4 is not meets-bar; id 5 has no projection
  await page.close();
});

test('REQ-611 C: no costed use case reads "no cost yet", never 0%', async () => {
  const page = await open(() => window.showHeader({ roi: null, value: 0, cost: 0, costed: 0, total: 4, left_out: 4 }));
  const t = await card(page, 'Expected ROI').innerText();
  assert.doesNotMatch(t, /0%/); assert.match(t, /No cost|no cost/);
  await page.close();
});

test('REQ-611 C: the card shows the rate, names the exclusion, and "See the sums" shows value, cost and the formula', async () => {
  const page = await open(() => window.showHeader(window.sample()));
  const c = card(page, 'Expected ROI');
  const t = await c.innerText();
  assert.match(t, /30%/); assert.match(t, /2 of 3 have a cost; 1 left out/); assert.match(t, /3 years/i);
  await c.getByRole('button', { name: /See the sums/ }).click();
  const s = await c.innerText();
  assert.match(s, /\$1,300|\$1\.3K/); assert.match(s, /\$1,000|\$1\.0K|\$1K/); assert.match(s, /value.*cost.*cost|\(.*-.*\)\s*\/|÷/is);
  await page.close();
});

test('REQ-611 A: the card reads "Discovery effort saved", no user-facing "Consultant" text', async () => {
  const page = await open(() => window.showHeader(window.sample()));
  assert.equal(await card(page, 'Discovery effort saved').count(), 1);
  assert.doesNotMatch(await page.locator('body').innerText(), /onsultant/);
  await page.getByRole('button', { name: 'Why?' }).click();
  assert.doesNotMatch(await page.locator('body').innerText(), /onsultant/);
  await page.close();
});

test('REQ-610 B + REQ-609: counts row is Use cases, Avg Inspire score, Value calculated, MVPs live; three equal cards', async () => {
  const page = await open(() => window.showHeader(window.sample()));
  const labels = await page.locator('[data-run-stat] dt').allInnerTexts();
  assert.deepEqual(labels.map((l) => l.toUpperCase()), ['USE CASES', 'AVG INSPIRE SCORE', 'VALUE CALCULATED', 'MVPS LIVE']);
  const w = await page.evaluate(() => ['Business value at stake', 'Expected ROI', 'Discovery effort saved'].map((n) => Math.round(document.querySelector(`[aria-label="${n}"]`).getBoundingClientRect().width)));
  assert.ok(w[0] > 100 && Math.max(...w) - Math.min(...w) <= 1, `equal widths ${w}`);
  await page.close();
});

test('REQ-610 B: the header takes the page avgInspireScore, no second calculation', () => {
  const src = fs.readFileSync(path.join(here, '../../src/pages/ResultsPage.jsx'), 'utf8');
  assert.match(src, /\['Avg Inspire score'.*avgInspireScore/);
  assert.equal((src.match(/_scoreSum \/ _scoreN/g) || []).length, 1);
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
