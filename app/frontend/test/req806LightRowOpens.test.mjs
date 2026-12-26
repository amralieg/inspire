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
