// W54: the value count-up never shows a partial number as settled. In a hidden tab requestAnimationFrame does not tick, so the box must show the final amount.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'w54-'));
const outfile = path.join(dir, 'box.js');
const entry = `import { createElement as h, useState } from 'react'; import { createRoot } from 'react-dom/client'; import ValueBox from './src/components/ValueBox.jsx';
const mk = (amount) => ({ verb: 'INCREASE REVENUE', period: 'Per Year', estimated: true, entries: [{ kind: 'money', unit: 'USD', amount }] });
function App() { const [a, setA] = useState('startAmount' in window ? window.startAmount : 1e6); window.setAmount = setA; return h(ValueBox, { yearly: a == null ? null : mk(a) }); }
createRoot(document.getElementById('r')).render(h(App));`;
await build({ stdin: { contents: entry, resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' }, bundle: true, platform: 'browser', format: 'iife', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' } });
const code = readFileSync(outfile, 'utf8');
rmSync(dir, { recursive: true, force: true });

// Amount shown 150 ms after the figure changes, then (after the 500 ms count-up could have finished) the settled amount.
async function amountsAfterChange(hidden, empty = false) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    // A hidden page: document.hidden is true and rAF never fires (as in a background tab). Init scripts run on the next navigation.
    if (hidden) await page.addInitScript(() => { Object.defineProperty(document, 'hidden', { get: () => true }); window.requestAnimationFrame = () => 1; });
    if (empty) await page.addInitScript(() => { window.startAmount = null; });
    await page.goto('about:blank');
    await page.setContent('<div id="r"></div>');
    await page.addScriptTag({ content: code });
    const amount = page.locator('[data-value-amount]');
    if (!empty) await amount.waitFor();
    await page.evaluate(() => window.setAmount(9e6));
    if (empty) await amount.waitFor();
    await page.waitForTimeout(150);
    const early = (await amount.innerText()).trim();
    await page.waitForTimeout(800);
    return { early, settled: (await amount.innerText()).trim() };
  } finally {
    await browser.close();
  }
}

test('a hidden page shows the final amount at once, not a partial count-up', async () => {
  const { early, settled } = await amountsAfterChange(true);
  assert.equal(early, '$9M');
  assert.equal(settled, '$9M');
});

test('a visible page still counts up (partial early, final after)', async () => {
  const { early, settled } = await amountsAfterChange(false);
  assert.notEqual(early, '$9M');
  assert.equal(settled, '$9M');
});

test('a first amount that arrives after the box was empty shows at once, not counted up from zero', async () => {
  const { early, settled } = await amountsAfterChange(false, true);
  assert.equal(early, '$9M');
  assert.equal(settled, '$9M');
});
