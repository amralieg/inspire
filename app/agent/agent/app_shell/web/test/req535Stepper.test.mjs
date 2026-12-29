// REQ-535: the rendered guided answer is a stepper of Look, What you see, What it means, Do this, Then check, one step at a time, all five under Show all steps.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { guideOf } from '../src/guide.js';

const src = (f) => new URL(`../src/${f}`, import.meta.url).pathname;
const col = (name, type = 'STRING') => ({ name, type });
const answer = (values) => ({
  columns: [col('product'), col('gain', 'DOUBLE')],
  rows: values.map((v, i) => ({ product: `P${v}`, gain: v, record_key: `k${i + 1}` })),
});
const page = (kind) => ({ id: 'p1', kind, records: { label_title: 'Item' } });

// Vite turns an eager import.meta.glob into a static namespace import; do the same so any version of the component bundles under esbuild.
const viteGlob = {
  name: 'vite-glob',
  setup(b) {
    b.onLoad({ filter: /\.jsx$/ }, async (args) => {
      const imports = [];
      const code = (await readFile(args.path, 'utf8')).replace(/import\.meta\.glob\(\s*'([^']+)'\s*,\s*\{\s*eager:\s*true\s*\}\s*\)/g, (_m, p) => {
        imports.push(`import * as __glob${imports.length} from '${p}';`);
        return `{ '${p}': __glob${imports.length - 1} }`;
      });
      return { contents: `${imports.join('\n')}\n${code}`, loader: 'jsx' };
    });
  },
};

const ENTRY = `
import { createElement } from 'react';
import { createRoot } from 'react-dom/client';
import GuidedAnswer from ${JSON.stringify(src('GuidedAnswer.jsx'))};
import { guideOf } from ${JSON.stringify(src('guide.js'))};
window.mount = (answer, page, person, decisions) => {
  window.calls = [];
  const genie = { key: 'p1', offer: (...a) => { window.calls.push(a); }, openRecord: () => {}, confirm() {}, cancel() {}, undoSaved() {} };
  const guide = guideOf(answer, page, { decisions });
  createRoot(document.getElementById('root')).render(createElement(GuidedAnswer, { guide, genie, message: { k: 'p1', n: 1, agent: true }, person }));
};`;

let browser;
let bundle;
before(async () => {
  const out = await build({ stdin: { contents: ENTRY, resolveDir: src('.'), loader: 'jsx' }, bundle: true, write: false, format: 'iife', platform: 'browser',
    jsx: 'automatic', loader: { '.css': 'empty' }, plugins: [viteGlob], define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent' });
  bundle = out.outputFiles[0].text;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); });

async function open(decisions) {
  const p = await browser.newPage();
  await p.setContent('<div id="root"></div>');
  await p.addScriptTag({ content: bundle });
  await p.evaluate(([a, pg, d]) => window.mount(a, pg, 'me@example.com', d), [answer([600, 300, 100]), page('driver_breakdown'), decisions]);
  return p;
}

const TITLES = ['Look', 'What you see', 'What it means', 'Do this', 'Then check'];

test('REQ-535: the rendered answer opens on Look and Next walks the five steps in order', async () => {
  const p = await open(true);
  const seen = [];
  for (let i = 0; i < TITLES.length; i += 1) {
    seen.push(await p.locator('[data-guide-step] h4').innerText());
    assert.equal(await p.locator('[data-guide-step]').count(), 1, 'one step at a time');
    if (i < TITLES.length - 1) await p.getByRole('button', { name: 'Next' }).click();
  }
  assert.deepEqual(seen.map((t) => t.replace(/^\d+/, '')), TITLES);
  assert.equal(await p.getByRole('button', { name: 'Next' }).isDisabled(), true, 'Then check is the last step');
  await p.close();
});

test('REQ-535: Show all steps renders the five numbered headings', async () => {
  const p = await open(true);
  await p.getByRole('button', { name: 'Show all steps' }).click();
  const heads = await p.locator('[data-guide-step] h4').allInnerTexts();
  assert.deepEqual(heads, TITLES.map((t, i) => `${i + 1}${t}`));
  await p.close();
});
