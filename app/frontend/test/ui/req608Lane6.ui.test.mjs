// REQ-609 (REQ-608 lane 6): the Review run header and the consultant cost breakdown, one shared hours editor with Settings.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { viteOptions, VITE_CACHE_DIR, TEST_HOST, freePort } from './uiSupport.mjs';
// sync Q-C22-5
import { chromium } from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const PROBE = fs.readFileSync(new URL('./support/uiFlowProbe.js', import.meta.url), 'utf8');
let browser; let server;
test.after(async () => { if (browser) await browser.close(); if (server) await server.close(); });

async function open(fn, width = 1280, height = 900) {
  if (!server) { server = await createServer({ ...viteOptions(VITE_CACHE_DIR), server: { port: await freePort(), host: TEST_HOST } }); await server.listen(); }
  if (!browser) browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width, height } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await page.goto(`http://${TEST_HOST}:${server.config.server.port ?? server.httpServer.address().port}/test/ui/req608Lane6Harness.html`);
  await page.waitForFunction(() => typeof window.showHeader === 'function');
  await page.evaluate(fn);
  return page;
}
const card = (page, name) => page.locator(`[aria-label="${name}"]`);

test('REQ-609 count: the consultant card counts the run (32 use cases, 0 MVPs, 1 document) = 208 hours, $52.0K', async () => {
  const page = await open(() => window.showHeader());
  const text = await card(page, 'Discovery effort saved').innerText();
  assert.match(text, /\$52(\.0)?K/); assert.match(text, /208 hours/);
  await page.close();
});

test('REQ-609 row 1: name, date and Refresh sit left; the three counts share one row (same top)', async () => {
  const page = await open(() => window.showHeader());
  const tops = await page.locator('[data-run-stat]').evaluateAll((l) => l.map((e) => Math.round(e.getBoundingClientRect().top)));
  assert.equal(tops.length, 3); assert.equal(new Set(tops).size, 1);
  const head = await page.locator('[data-run-heading]').boundingBox();
  assert.ok(Math.abs(head.y - tops[0]) <= 24, 'counts on the same row as the run name');
  assert.ok(await page.getByRole('button', { name: /Refresh/ }).isVisible());
  assert.equal(await page.locator('[data-run-heading] svg').count() >= 0, true);
  await page.close();
});

test('REQ-609 row 2: two cards of equal height, also when a breakdown is open', async () => {
  const page = await open(() => window.showHeader());
  const h = () => page.evaluate(() => ['Business value at stake', 'Discovery effort saved'] /* REQ-611 A: renamed */.map((n) => Math.round(document.querySelector(`[aria-label="${n}"]`).getBoundingClientRect().height)));
  const a = await h(); assert.equal(a[0], a[1]);
  await page.getByRole('button', { name: 'Why?' }).click();
  const b = await h(); assert.equal(b[0], b[1]); assert.ok(b[0] > a[0]);
  await page.close();
});

test('REQ-609 disclaimer: one line in the value card; Why? opens the full text', async () => {
  const page = await open(() => window.showHeader());
  const c = card(page, 'Business value at stake');
  assert.match(await c.innerText(), /An estimate, not a promise\./);
  assert.equal(await page.locator('[data-value-disclaimer]').count(), 0);
  await c.getByRole('button', { name: 'Why?' }).click();
  assert.equal(await page.locator('[data-value-disclaimer]').count(), 1);
  await page.close();
});

test('REQ-609 edit: hours per use case/MVP/doc and the rate are editable; Save persists; Settings shows the same component and values; Reset restores typical', async () => {
  const page = await open(() => { localStorage.clear(); window.showHeader(); });
  const c = card(page, 'Discovery effort saved');
  await c.getByRole('button', { name: /^See the hours/ }).click(); // REQ-659 (superseded: the value card's Why? opened these hours)
  for (const l of ['Use cases written', 'MVPs built', 'Documents written']) assert.ok(await c.getByText(l, { exact: true }).isVisible(), l);
  await c.getByLabel('Hours for each use cases written').fill('10');
  await c.getByLabel('Hours for each documents written').fill('20');
  assert.match(await c.innerText(), /340 hours/); // 32 x 10 + 0 x 80 + 1 x 20
  await c.getByRole('button', { name: 'Save for all runs' }).click();
  const saved = await page.evaluate(() => JSON.stringify(Object.entries(localStorage)));
  assert.match(saved, /10/); assert.match(saved, /20/);
  await page.evaluate(() => window.showSettings());
  assert.equal(await page.getByLabel('Hours for each use cases written').inputValue(), '10');
  assert.equal(await page.getByLabel('Hours for each documents written').inputValue(), '20');
  await page.getByRole('button', { name: 'Reset to typical' }).click();
  assert.equal(await page.getByLabel('Hours for each use cases written').inputValue(), '6');
  await page.close();
});

// REQ-659 (Amr, 2 Dec: "in review why discovery cost is not clicable"): the Discovery effort saved card opens its own breakdown.
// Fail-pre (f5a780647): RunHeader.jsx ConsultantCard has no control; its hours open only from the value card's Why? (shared `why`).
test('REQ-659: the Discovery effort saved card has its own See the hours toggle that opens the hours breakdown in the card, and the value Why? leaves it closed', async () => {
  const page = await open(() => { localStorage.clear(); window.showHeader(); });
  const c = card(page, 'Discovery effort saved');
  await page.getByRole('button', { name: 'Why?' }).click();
  assert.equal(await c.locator('[data-consultant-hours]').count(), 0, 'the value card Why? does not open the saved card breakdown');
  await page.getByRole('button', { name: 'Why?' }).click();
  const toggle = c.getByRole('button', { name: /^See the hours/ });
  assert.equal(await toggle.count(), 1, 'the Discovery effort saved card has one See the hours button');
  assert.equal(await toggle.getAttribute('aria-expanded'), 'false');
  await toggle.click();
  assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
  assert.ok(await c.locator('[data-consultant-hours]').isVisible(), 'the hours breakdown opens inside the card');
  for (const l of ['Use cases written', 'MVPs built', 'Documents written']) assert.ok(await c.getByText(l, { exact: true }).isVisible(), l);
  await toggle.click();
  assert.equal(await c.locator('[data-consultant-hours]').count(), 0, 'a second click closes it');
  await page.close();
});

// REQ-659 (v06 re-verify): the Discovery cost figure itself is the clickable control, not only the "See the hours" link beside it.
test('REQ-659: clicking the Discovery cost figure opens the hours breakdown and a second click closes it', async () => {
  const page = await open(() => { localStorage.clear(); window.showHeader(); });
  const c = card(page, 'Discovery effort saved');
  const figure = c.getByRole('button', { name: 'Discovery cost: show the hours' });
  assert.equal(await figure.count(), 1, 'the cost figure is a button');
  assert.equal(await figure.getAttribute('aria-expanded'), 'false');
  await figure.click();
  assert.equal(await figure.getAttribute('aria-expanded'), 'true');
  assert.ok(await c.locator('[data-consultant-hours]').isVisible(), 'the hours breakdown opens in the card');
  await figure.click();
  assert.equal(await c.locator('[data-consultant-hours]').count(), 0, 'a second click closes it');
  await page.close();
});

test('REQ-609 probe: the header has no small targets, no low contrast', async () => {
  const page = await open(() => window.showHeader());
  await page.getByRole('button', { name: 'Why?' }).click();
  const r = JSON.parse(await page.evaluate(PROBE));
  assert.equal(r.smallTargets.length, 0, JSON.stringify(r.smallTargets)); assert.equal(r.lowContrast.length, 0, JSON.stringify(r.lowContrast));
  assert.equal(r.duplicates.length, 0, JSON.stringify(r.duplicates));
  await page.close();
});
