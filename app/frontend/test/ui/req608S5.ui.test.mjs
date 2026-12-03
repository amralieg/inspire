// REQ-608 s5 chunk 1: value#3 (Keep/Edit icon cards), value#11 (Open App primary), value#12 (value once), value#15 (one uninstall path), value#16 (per-row Start).
import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { viteOptions, VITE_CACHE_DIR, TEST_HOST, freePort } from './uiSupport.mjs';
// sync Q-C22-5
import { chromium } from 'playwright';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { HARNESS_USE_CASE, STUDIO_STATE } from './implementFixtures.js';

let server;
let browser;
test.after(async () => { if (browser) await browser.close(); if (server) await server.close(); await closeBrowser(); });

async function openHarness() {
  if (!server) { server = await createServer({ ...viteOptions(VITE_CACHE_DIR), server: { port: await freePort(), host: TEST_HOST } }); await server.listen(); }
  if (!browser) browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.goto(`http://${TEST_HOST}:${server.config.server.port ?? server.httpServer.address().port}/test/ui/req608S5Harness.html`);
  await page.waitForFunction(() => typeof window.show === 'function');
  return page;
}

test('value#3: Keep and Edit are two icon option cards, 56px+ tall', async () => {
  const page = await openHarness();
  try {
    const cards = page.locator('[data-measure-settings] [data-option-card]');
    assert.equal(await cards.count(), 2);
    for (const id of ['keep', 'edit']) {
      const card = page.locator(`[data-option-card="${id}"]`);
      assert.equal(await card.locator('svg').count() >= 1, true, `${id} has an icon`);
      assert.ok((await card.boundingBox()).height >= 56, `${id} is 56px+ tall`);
    }
    await page.locator('[data-option-card="edit"]').click();
    await page.locator('[data-measure-editor]').waitFor();
  } finally { await page.close(); }
});

const OWNER_UC = 'N01-U01';
const mountTotals = (app) => app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json({
  run: { totals: [], n: 1, n_calculated: 1, n_estimated: 0, n_none: 0, n_measured: 0, by_verb: [] },
  use_cases: { [OWNER_UC]: { status: 'calculated', verb: 'REDUCE COST', amount: 6000, currency: 'AED' } } }));

const OTHERS = ['Two', 'Three', 'Four', 'Five', 'Six'].map((n, i) => ({ id: `N01-U0${i + 2}`, Name: `Case ${n}`, use_case: `Case ${n}`, _domain: 'Supply',
  statement: 'Plan stock', primary_table: 'main.s.orders', tables_involved: 'main.s.orders' }));
async function withBuilt(fn) {
  const ui = await openUi('implement', { ...STUDIO_STATE, useCases: [{ ...HARNESS_USE_CASE, _domain: 'Retention' }, ...OTHERS] }, '', { mount: mountTotals });
  try {
    const header = ui.page.locator('header[data-pinned-name]');
    await header.locator('[data-vibe-features]').waitFor({ timeout: 20000 });
    await fn(ui.page, header);
  } finally { await ui.close(); }
}

test('value#11: the first header action is the filled Open App link', () => withBuilt(async (page, header) => {
  const first = header.locator('a, button').filter({ hasText: /\S/ }).first();
  assert.match((await first.innerText()).trim(), /^Open App/);
  assert.equal(await first.getAttribute('href'), STUDIO_STATE.history[0].app_url);
  assert.notEqual(await first.evaluate((el) => getComputedStyle(el).backgroundColor), 'rgba(0, 0, 0, 0)', 'filled');
}));

test('value#12: the value line shows once, in the header', () => withBuilt(async (page, header) => {
  await page.locator('[data-value-estimate="value"]').first().waitFor({ timeout: 15000 });
  assert.equal(await page.locator('[data-value-estimate="value"]').count(), 1);
  assert.equal(await header.locator('[data-value-estimate="value"]').count(), 1);
}));

test('value#15: one uninstall path, in the header', () => withBuilt(async (page, header) => {
  assert.equal(await page.getByRole('button', { name: /^Uninstall/ }).count(), 1);
  assert.equal(await header.getByRole('button', { name: /Uninstall this use case/ }).count(), 1);
}));

test('value#16: every Not built row has its own Start affordance', () => withBuilt(async (page) => {
  const notBuilt = page.getByRole('navigation', { name: 'Use cases' }).getByRole('region', { name: 'Not built' });
  await notBuilt.waitFor();
  assert.equal(await notBuilt.locator('button[aria-current], button:has(> div)').count(), 5);
  assert.equal(await notBuilt.locator('[data-row-start]').count(), 5);
}));
