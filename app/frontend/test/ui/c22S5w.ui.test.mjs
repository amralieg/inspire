// c22 S5w: proposal#10 (review step) and docs#4 (docs stepper).
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { viteOptions, VITE_CACHE_DIR, TEST_HOST, freePort } from './uiSupport.mjs';
// sync Q-C22-5
import { chromium } from 'playwright';

let browser;
let server;
test.after(async () => { if (browser) await browser.close(); if (server) await server.close(); });

async function open(what, width = 1280, height = 800) {
  if (!server) { server = await createServer({ ...viteOptions(VITE_CACHE_DIR), server: { port: await freePort(), host: TEST_HOST } }); await server.listen(); }
  if (!browser) browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await page.goto(`http://${TEST_HOST}:${server.config.server.port ?? server.httpServer.address().port}/test/ui/c22S5wHarness.html`);
  await page.waitForFunction(() => typeof window.show === 'function');
  await page.evaluate((w) => window.show(w), what);
  return page;
}

test('docs#4: the 9-step stepper is one row, every step is in it (REQ-608 docs#4, decided newer than RC11K3-K12-04 wrapping)', async () => {
  const page = await open('docs');
  const r = await page.evaluate(() => {
    const ol = document.querySelector('ol[aria-label="Steps"]');
    const tops = new Set([...ol.children].map((li) => Math.round(li.getBoundingClientRect().top)));
    return { rows: tops.size, steps: ol.children.length, wraps: getComputedStyle(ol).flexWrap };
  });
  assert.equal(r.wraps, 'nowrap');
  assert.equal(r.rows, 1, 'one row of steps');
  assert.equal(r.steps, 9, 'every step is in the strip');
  await page.close();
});

test('proposal#10: the review step shows summary cards with Edit (>= 24px), runs, then Advanced closed at the bottom', async () => {
  const page = await open('review');
  const r = await page.evaluate(() => {
    const edits = [...document.querySelectorAll('button[aria-label^="Edit "]')].map((b) => b.getBoundingClientRect());
    const runs = document.querySelector('[data-runs]').getBoundingClientRect();
    const adv = document.querySelector('[data-wiz-advanced]');
    const sum = adv.querySelector('summary').getBoundingClientRect();
    return { n: edits.length, minH: Math.min(...edits.map((e) => e.height)), minW: Math.min(...edits.map((e) => e.width)), below: adv.getBoundingClientRect().top >= runs.bottom, open: adv.open, sumH: sum.height };
  });
  assert.equal(r.n, 6); // 63a723080 (K08-05): Review adds Row filters and Use-case label cards, six in all
  assert.ok(r.minH >= 24 && r.minW >= 24, `Edit targets ${r.minW}x${r.minH}`);
  assert.ok(r.below && !r.open, 'Advanced is closed below the runs');
  assert.ok(r.sumH >= 24, `Advanced summary height ${r.sumH}`);
  await page.close();
});
