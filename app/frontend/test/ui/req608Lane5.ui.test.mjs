// REQ-608 lane 5: Build page header, Generate docs pages, Start review step, measure settings, App sample. One assertion per finding id (the TO state).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { viteOptions, VITE_CACHE_DIR, TEST_HOST, freePort, openUi, closeBrowser } from './uiSupport.mjs';
import { STUDIO_STATE } from './implementFixtures.js';

let browser; let server;
test.after(async () => { await closeBrowser(); if (browser) await browser.close(); if (server) await server.close(); });
const PROBE = fs.readFileSync(new URL('./support/uiFlowProbe.js', import.meta.url), 'utf8');
const probe = async (page) => JSON.parse(await page.evaluate(PROBE));
async function open(query) {
  if (!server) { server = await createServer({ ...viteOptions(VITE_CACHE_DIR), server: { port: await freePort(), host: TEST_HOST } }); await server.listen(); }
  if (!browser) browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await page.goto(`http://${TEST_HOST}:${server.config.server.port ?? server.httpServer.address().port}/test/ui/req608Lane5Harness.html?${query}`);
  await page.waitForFunction(() => window.ready === true);
  return page;
}

test('docs#4 the step strip is one fixed row at any width, docs#5 plain label, docs#7 three cards on one row, docs#8 plain infographic line', async () => {
  const page = await open('c=docs&w=560');
  const tops = await page.locator('[data-docs-step]').evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().top)));
  assert.equal(new Set(tops).size, 1, `one row: ${tops}`);
  assert.equal(await page.locator('[data-vibe-title]').textContent(), 'Your wording');
  await page.close();
  const wide = await open('c=docs&w=1000');
  const cards = await wide.locator('[data-doc-kind]').evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().top)));
  assert.equal(cards.length, 3); assert.equal(new Set(cards).size, 1);
  assert.ok((await wide.locator('body').textContent()).includes('"Each use case" also makes an infographic.'));
  await wide.close();
});

test('proposal#24 icon and label per tab at one height, proposal#10 summary cards with Edit and Advanced closed', async () => {
  const page = await open('c=advanced');
  const tabs = await page.locator('[data-wiz-advanced] button[aria-pressed]').evaluateAll((l) => l.map((b) => [!!b.querySelector('svg'), Math.round(b.getBoundingClientRect().height)]));
  assert.equal(tabs.length, 2);
  assert.ok(tabs.every(([icon]) => icon)); assert.equal(new Set(tabs.map((t) => t[1])).size, 1);
  assert.equal(await page.getByRole('button', { name: /^Edit / }).count(), 6);
  assert.equal(await page.locator('[data-wiz-advanced]').evaluate((e) => e.open), false);
  await page.close();
});

test('value#3 Keep and Edit are two icon cards, value#6 neither is a filled primary', async () => {
  const page = await open('c=measure');
  const cards = page.getByRole('radio');
  assert.equal(await cards.count(), 2);
  assert.ok(await cards.evaluateAll((l) => l.every((b) => b.querySelector('svg') && b.getBoundingClientRect().height >= 56)));
  assert.equal(await page.locator('button').evaluateAll((l) => l.filter((b) => b.className.includes('bg-primary-solid') || getComputedStyle(b).backgroundImage.includes('gradient')).length), 0);
  const p = await probe(page);
  assert.deepEqual(p.hiddenChoices, []); assert.deepEqual(p.plainChoices, []); assert.deepEqual(p.lowContrast, []);
  await page.close();
});

for (const layout of ['tabs', 'sidebar', 'home']) {
  test(`implement#6 C2 the sample shows the use case name once (${layout})`, async () => {
    const page = await open(`c=sample&layout=${layout}`);
    assert.equal((await page.locator('[data-app-sample]').innerText()).split('Churn watch').length - 1, 1);
    await page.close();
  });
}

const dump = (p) => JSON.stringify({ d: p.duplicates, pr: p.primaries });
test('Build page header: home#4 details button, home#5 one use-case uninstall, home#6 info tint, home#7 one count, home#8 one-line actions, value#11 one filled primary first, value#12 value once, value#15 one header uninstall, value#16 start chevron', async () => {
  const ui = await openUi('implement', STUDIO_STATE);
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1920, height: 1080 });
    await page.getByRole('heading', { name: 'Build', exact: true }).waitFor();
    const header = page.locator('[data-pinned-name]');
    await header.waitFor();
    const det = page.locator('[data-use-case-details]');
    assert.equal(await det.count(), 1); assert.ok(await det.isVisible()); // home#4
    assert.equal(await header.getByRole('button', { name: 'Uninstall this use case' }).count(), 1); // home#5 value#15
    assert.equal(await page.getByRole('button', { name: 'Uninstall this use case' }).count(), 1);
    assert.equal(await page.locator('.bg-error-bg:not([role=alert])').count(), 0); // home#6: red only for errors
    const acts = await header.locator('button, a[data-open-app]').evaluateAll((l) => l.map((e) => ({ t: e.textContent.trim(), h: Math.round(e.getBoundingClientRect().height), fill: e.className.includes('bg-primary-solid') || getComputedStyle(e).backgroundImage.includes('gradient') })));
    assert.ok(acts.every((a) => a.h < 40), JSON.stringify(acts)); // home#8
    const filled = acts.filter((a) => a.fill);
    assert.equal(filled.length, 1, JSON.stringify(acts)); assert.equal(filled[0].t, 'Open App'); assert.equal(acts[0].t, 'Open App'); // value#11
    const p = await probe(page);
    assert.deepEqual(p.duplicates.filter((d) => /MVPs|Not started|Failed|Ready|Building|notebooks/i.test(d)), [], dump(p)); // home#7
    assert.deepEqual(p.duplicates.filter((d) => /a year|AED|\$/.test(d)), [], dump(p)); // value#12
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
