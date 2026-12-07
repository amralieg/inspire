// REQ-608 lane 8: landing page, locked header tabs, catalog grid, domains step. One assertion per finding id (the TO state) plus the ui-flow-review probe.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createServer } from 'vite';
import { viteOptions, VITE_CACHE_DIR, TEST_HOST, freePort } from './uiSupport.mjs';
// sync Q-C22-5
import { chromium } from 'playwright';

const PROBE = fs.readFileSync(path.join(os.homedir(), '.claude/skills/ui-flow-review/probe.js'), 'utf8');
let browser; let server;
test.after(async () => { if (browser) await browser.close(); if (server) await server.close(); });

async function open(kind, { theme = 'light', width = 1280, height = 800, wait = '' } = {}) {
  if (!server) { server = await createServer({ ...viteOptions(VITE_CACHE_DIR), server: { port: await freePort(), host: TEST_HOST } }); await server.listen(); }
  if (!browser) browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => console.log('PAGEERR', e.message));
  await page.goto(`http://${TEST_HOST}:${server.config.server.port ?? server.httpServer.address().port}/test/ui/req608Lane8Harness.html?c=${kind}&theme=${theme}`);
  await page.waitForFunction(() => window.ready === true);
  if (wait) await page.waitForSelector(wait);
  return page;
}
const probe = async (page) => JSON.parse(await page.evaluate(PROBE));
// The probe paints a translucent background over white, which misreads Tailwind tokens such as bg-warning-bg and the translucent nav; this reads the same
// text/background pairs with every layer blended (gradient fills and gradient-clipped text are skipped: they are checked by their own token).
const contrast = (page) => page.evaluate(() => {
  const cv = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  const rgba = (c) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); const d = cv.getImageData(0, 0, 1, 1).data; return [d[0], d[1], d[2], d[3] / 255]; };
  const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const under = (el) => { const layers = []; for (let e = el; e; e = e.parentElement) { const s = getComputedStyle(e); if (s.backgroundImage !== 'none') return null; const c = rgba(s.backgroundColor); if (c[3] > 0) layers.push(c); if (c[3] === 1) break; } let out = [255, 255, 255]; for (const c of layers.reverse()) out = out.map((v, i) => c[i] * c[3] + v * (1 - c[3])); return out; };
  const bad = [];
  for (const el of document.querySelectorAll('p, span, label, td, th, a, button, li, h1, h2, h3, h4, summary')) {
    const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    if (!r.width || !r.height || s.visibility === 'hidden' || !el.childNodes.length || ![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    const bg = under(el); const fg = rgba(s.color);
    if (!bg || fg[3] === 0) continue;
    const f = fg.slice(0, 3).map((v, i) => v * fg[3] + bg[i] * (1 - fg[3]));
    const [a, b] = [lum(f), lum(bg)]; const ratio = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const large = parseFloat(s.fontSize) >= 24 || (parseFloat(s.fontSize) >= 18.66 && +s.fontWeight >= 700);
    if (ratio < (large ? 3 : 4.5)) bad.push(`${ratio.toFixed(2)} ${el.innerText.trim().slice(0, 40)}`);
  }
  return bad;
});
const clean = async (page, p) => { assert.deepEqual(p.hiddenChoices, []); assert.deepEqual(p.plainChoices, []); assert.deepEqual(await contrast(page), []); assert.deepEqual(p.smallTargets, []); };

const settled = async (theme) => { const page = await open('landing', { theme }); await page.waitForTimeout(1500); return page; }; // the reveal has run (home#13)
const THEMES = ['light', 'dark'];
for (const theme of THEMES) {
  test(`landing ${theme}: home#13 results#10 I1 text is 4.5:1 once settled`, async () => {
    const page = await settled(theme);
    assert.deepEqual(await contrast(page), []);
    await page.close();
  });
  test(`landing ${theme}: home#14 results#12 C3 one filled Get Started, the other a text link`, async () => {
    const page = await settled(theme);
    assert.equal(await page.locator('[data-landing-actions]').count(), 2);
    assert.equal(await page.locator('button:has-text("Get Started")').evaluateAll((l) => l.filter((b) => getComputedStyle(b).backgroundImage.includes('gradient')).length), 1);
    await page.close();
  });
  test(`landing ${theme}: home#15 C2 each domain name once`, async () => {
    const page = await settled(theme);
    const text = await page.evaluate(() => document.body.textContent);
    for (const d of ['Customer Intelligence', 'Financial Analytics', 'Operations', 'Risk & Compliance']) assert.equal(text.split(d).length - 1, 1, `${d} shown once`);
    await page.close();
  });
  test(`landing ${theme}: results#11 value#17 I2 24 px hit height; probe clean`, async () => {
    const page = await settled(theme);
    for (const sel of ['button:has-text("Workspace setup")', 'a:has-text("Inspire GitHub Issues page")']) assert.ok((await page.locator(sel).boundingBox()).height >= 24, sel);
    const p = await probe(page);
    assert.deepEqual(p.hiddenChoices, []); assert.deepEqual(p.plainChoices, []); assert.deepEqual(p.smallTargets, []);
    await page.close();
  });
}

test('landing home#22 E4: every section has the same 96 px gap and nothing is clipped', async () => {
  const page = await open('landing');
  const r = await page.evaluate(() => [...document.querySelectorAll('[data-landing-slides] > section')].map((s) => {
    const c = getComputedStyle(s); return { pad: parseFloat(c.paddingTop) + parseFloat(c.paddingBottom), clipped: s.scrollHeight > s.clientHeight };
  }));
  assert.equal(r.length, 6);
  assert.deepEqual(r.map((x) => x.pad), [96, 96, 96, 96, 96, 96]);
  assert.deepEqual(r.map((x) => x.clipped), [false, false, false, false, false, false]);
  await page.close();
});

test('header home#3 I1: locked tabs keep 4.5:1 text and the lock reason is the tooltip', async () => {
  for (const theme of ['light', 'dark']) {
    const page = await open('header', { theme });
    const p = await probe(page);
    assert.deepEqual(await contrast(page), []); assert.deepEqual(p.smallTargets, []);
    const t = await page.locator('nav button').evaluateAll((l) => l.map((b) => [b.textContent.trim(), b.disabled, b.title, getComputedStyle(b.querySelector('span span')).opacity]));
    const monitor = t.find((x) => x[0].includes('Monitor'));
    assert.equal(monitor[1], true); assert.match(monitor[2], /Start a run/);
    assert.equal(await page.locator('nav button:disabled span.font-mono').evaluateAll((l) => l.every((e) => getComputedStyle(e).opacity === '1')), true);
    await page.close();
  }
});

test('grid proposal#2 C4 tri-state parent, proposal#21 E3+I2 short status and 24 px targets', async () => {
  const page = await open('grid', { }); 
  await page.waitForSelector('[data-grid-row="main"]');
  const box = (n) => page.locator(`[data-grid-row="${n}"] input[type=checkbox]`);
  await page.getByRole('button', { name: 'Expand main', exact: true }).click();
  await page.getByRole('button', { name: 'Expand main.a', exact: true }).click();
  await page.getByRole('button', { name: 'Expand main.b', exact: true }).click();
  await box('main.a.t1').check();
  assert.equal(await box('main.a').evaluate((e) => e.indeterminate), true);
  assert.equal(await box('main').evaluate((e) => e.indeterminate), true);
  await box('main.a.t2').check();
  assert.deepEqual(await page.evaluate(() => window.picked), ['main.a']);
  await box('main.b.t3').check(); await box('main.b.t4').check();
  assert.deepEqual(await page.evaluate(() => window.picked), ['main']); // highest fully-ticked ancestor
  assert.equal(await box('main').isChecked(), true);
  assert.equal(await box('main').evaluate((e) => e.indeterminate), false);
  await page.locator('[data-grid-locked-toggle]').click(); // c24_wizA #5: no-access catalogs sit behind one "Show N catalogs you cannot read" row
  const st = page.locator('[data-grid-row="locked_cat"] [data-grid-status]');
  assert.equal((await st.textContent()).replace(/\s+/g, ' ').trim(), 'No access · Request'); // short status
  assert.match(await st.getAttribute('title'), /USE CATALOG/); // the long text is the tooltip
  const b = await page.getByRole('button', { name: 'Request Access' }).boundingBox();
  assert.ok(b.height >= 24 && b.width >= 24);
  const pr = await probe(page);
  assert.deepEqual(pr.hiddenChoices, []); assert.deepEqual(pr.wrapped, []); assert.deepEqual(await contrast(page), []);
  await page.close();
});

test('domains REQ-640 the no-op merge line is shown (was proposal#17 G4+A4: absent), proposal#18 D3+E6 one row-action style and summary first', async () => {
  const page = await open('domains', { }, );
  await page.waitForSelector('[data-domain]');
  await page.waitForFunction(() => !document.body.textContent.includes('Merging'));
  assert.equal(await page.locator('[data-domains-dedupe]').count(), 1); // REQ-640: the multi-chunk pass always shows what it found, also when nothing merged (4 into 4)
  assert.equal((await page.locator('[data-domains-dedupe]').innerText()).trim(), '4 found, merged to 4.');
  const order = await page.evaluate(() => { const s = document.querySelector('[data-wiz-step=domains]'); return [...s.children].map((e) => e.tagName + ':' + (e.textContent || '').slice(0, 12)); });
  assert.match(order[0], /^P:\d+ domains/); // summary first
  const rowButtons = await page.locator('[data-domain] button').evaluateAll((l) => l.map((b) => b.getAttribute('aria-label') || b.textContent.trim()));
  assert.ok(rowButtons.length > 0);
  assert.ok(rowButtons.every((n) => /actions$|^Merge into |^(Rename|Remove|Merge|Split) /i.test(n)), rowButtons.join('|')); // REQ-647 5967d9394: the domain tiles carry icon buttons Rename/Remove/Merge/Split <name> (one style) // the row menu plus the visible Merge button (c23_wizflow #11 / e54d9aefc: Merge is no longer hidden in the menu)
  const pr = await probe(page);
  assert.deepEqual(pr.hiddenChoices.filter((h) => !/actions$/.test(h)), []); // the row menu is the decided style (proposal#18)
  assert.deepEqual(pr.plainChoices, []); assert.deepEqual(await contrast(page), []);
  await page.close();
});
