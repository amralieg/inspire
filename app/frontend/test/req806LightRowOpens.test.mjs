// REQ-806 REQ-C65-001: a light use case row (rows past the first 20 of a long list) opens its reader on click, Enter or Space like a full row.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const require = createRequire(import.meta.url);
const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'r806-')), 'b.js');
await build({
  stdin: {
    contents: "import { createRoot } from 'react-dom/client'; import { createElement } from 'react'; import { flushSync } from 'react-dom'; import { LightRows } from './src/components/results/UseCaseRow.jsx'; window.mount = (rows, onOpen) => { const el = document.createElement('div'); document.body.appendChild(el); flushSync(() => createRoot(el).render(createElement(LightRows, { rows, onOpen }))); };",
    resolveDir: root, loader: 'jsx',
  },
  bundle: true, platform: 'browser', format: 'iife', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' },
});
const code = readFileSync(outfile, 'utf8');

const ROWS = [{ uc: { 'Use Case Name': 'Churn watch' }, index: 20, rowAttrs: { 'data-row-key': 'k21' } }];

async function withRow(fn) {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent('<html><body></body></html>');
    await page.evaluate((c) => { window.opened = []; (0, eval)(c); }, code);
    await page.evaluate((rows) => window.mount(rows, (key) => window.opened.push(key)), ROWS);
    return await fn(page);
  } finally { await browser.close(); }
}

test('REQ-806 a light row opens its reader on click, and is focusable and shows a pointer', { timeout: 120000 }, async () => {
  await withRow(async (page) => {
    const p = await page.$eval('[data-row-light]', (e) => ({ tabIndex: e.tabIndex, className: e.className }));
    assert.equal(p.tabIndex, 0, 'a light row can take focus');
    assert.match(p.className, /cursor-pointer/);
    await page.click('[data-row-light]');
    assert.deepEqual(await page.evaluate(() => window.opened), ['k21'], 'the click opens the row by its key');
  });
});

test('REQ-806 a light row opens on Enter and Space on itself, and on no other key or inner target', { timeout: 120000 }, async () => {
  await withRow(async (page) => {
    const press = (key, inner = false) => page.evaluate(([k, inn]) => {
      const row = document.querySelector('[data-row-light]');
      let target = row;
      if (inn) { target = document.createElement('button'); row.appendChild(target); }
      const ev = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true });
      target.dispatchEvent(ev);
      return ev.defaultPrevented;
    }, [key, inner]);
    assert.equal(await press('Enter'), true);
    assert.equal(await press(' '), true);
    assert.equal(await press('a'), false);
    assert.equal(await press('Enter', true), false, 'a key pressed on a control inside the row does not open it');
    assert.deepEqual(await page.evaluate(() => window.opened), ['k21', 'k21']);
  });
});

const listOut = path.join(mkdtempSync(path.join(os.tmpdir(), 'r806l-')), 'b.js');
await build({
  stdin: {
    contents: "import { createRoot } from 'react-dom/client'; import { createElement } from 'react'; import { flushSync } from 'react-dom'; import { UseCaseList } from './src/components/results/UseCaseRow.jsx'; window.mountList = (n, openIdx) => { const ucs = Array.from({ length: n }, (_, i) => ({ 'Use Case Name': 'Case ' + i })); const keys = new Map(ucs.map((u, i) => [u, 'k' + i])); const el = document.createElement('div'); document.body.appendChild(el); flushSync(() => createRoot(el).render(createElement(UseCaseList, { ucs, keys, openKey: openIdx == null ? null : 'k' + openIdx, renderRow: (uc, i, key) => createElement('div', { key, 'data-use-case-row': '' }, uc['Use Case Name']), rowAttrsOf: () => ({}), onOpen: () => {} }))); };",
    resolveDir: root, loader: 'jsx',
  },
  bundle: true, platform: 'browser', format: 'iife', outfile: listOut, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' },
});
const listCode = readFileSync(listOut, 'utf8');

async function lightAfterQuiet(openIdx) {
  const { chromium } = require('playwright');
  const browser = await chromium.launch({ headless: true });
  try {
    const page = await browser.newPage();
    await page.setContent('<html><body></body></html>');
    await page.evaluate((c) => (0, eval)(c), listCode);
    await page.evaluate(([n, o]) => window.mountList(n, o), [200, openIdx]);
    const before = await page.locator('[data-row-light]').count();
    await page.waitForTimeout(2500);
    return [before, await page.locator('[data-row-light]').count()];
  } finally { await browser.close(); }
}

test('REQ-806 while a row is open the list does not fill in more full rows (an open row is not interrupted by the quiet-time fill-in)', { timeout: 120000 }, async () => {
  const [before, after] = await lightAfterQuiet(100);
  assert.equal(before, 179, 'the open row is full, the other rows past the first 20 are light');
  assert.equal(after, before, 'no fill-in step ran while a row is open');
});

test('REQ-806 with no row open the list fills in full rows once it has been quiet', { timeout: 120000 }, async () => {
  const [before, after] = await lightAfterQuiet(null);
  assert.ok(after < before, 'the fill-in made light rows full');
});
