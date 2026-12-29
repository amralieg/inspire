import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const SRC = new URL('../src/', import.meta.url).pathname;
const ENTRY = `import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import { RecordPanel } from './Records.jsx';
const meta = { label: 'name', key: 'id' };
const app = { user: { email: 'a@example.com' }, pages: [{ id: 'p1', title: 'Review Risky Card Payments', question: 'Which cards to hold?', records: meta, genie: { enabled: true } }], options: {}, genie: { enabled: true } };
window.calls = [];
const onExplain = async (...args) => { window.calls.push(args); return { text: 'Because the amount is high.' }; };
createRoot(document.getElementById('root')).render(createElement(RecordPanel, { meta, app, pageId: 'p1', row: { id: '71b5bbb38b', name: 'card 71b5bbb38b' }, list: {}, onClose() {}, onChanged() {}, onExplain }));`;

async function bundle(patch) {
  const plugins = patch ? [{ name: 'plant', setup(b) {
    b.onLoad({ filter: /Records\.jsx$/ }, (a) => ({ contents: patch(readFileSync(a.path, 'utf8')), loader: 'jsx', resolveDir: SRC }));
  } }] : [];
  const out = await build({ stdin: { contents: ENTRY, resolveDir: SRC, loader: 'jsx' }, bundle: true, write: false, format: 'iife', platform: 'browser', jsx: 'automatic',
    loader: { '.jsx': 'jsx', '.css': 'empty' }, define: { 'process.env.NODE_ENV': '"production"' }, plugins });
  return out.outputFiles[0].text;
}

async function clickExplain(patch) {
  const code = await bundle(patch);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.route('**/*', (r) => r.fulfill({ status: 404, body: '' }));
    await page.setContent('<div id="root"></div>');
    await page.addScriptTag({ content: code });
    const why = page.locator('section[aria-label="Why it is flagged"]');
    await why.getByRole('button', { name: /^Explain/ }).click();
    const inPlace = await why.locator('[data-explained="done"]').textContent({ timeout: 3000 }).catch(() => null);
    const calls = await page.evaluate(() => window.calls.map((c) => [c[0], c[3]]));
    return { inPlace, calls };
  } finally {
    await browser.close();
  }
}

test('REQ-302 must-keep: pressing Explain in the record drawer shows the answer inside the Why section, asked in place', async () => {
  const got = await clickExplain();
  assert.equal(got.inPlace, 'Because the amount is high.');
  assert.deepEqual(got.calls, [['record', { inPlace: true }]]);
});

test('REQ-302 must-fail: a drawer that drops the in-place answer or the in-place flag is caught', async () => {
  const noAnswer = await clickExplain((s) => s.replace('<ExplainedAnswer explained={explained} />', 'null'));
  assert.notEqual(noAnswer.inPlace, 'Because the amount is high.');
  const noFlag = await clickExplain((s) => s.replace('{ inPlace: true }', '{}'));
  assert.notDeepEqual(noFlag.calls, [['record', { inPlace: true }]]);
});
