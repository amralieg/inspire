// REQ-535: the rendered Do this step offers Start and Open only as the record action checks allow, including Genie-only mode.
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

async function rendered(answerValue, pageValue, decisions) {
  const p = await browser.newPage();
  await p.setContent('<div id="root"></div>');
  await p.addScriptTag({ content: bundle });
  await p.evaluate(([a, pg, d]) => window.mount(a, pg, 'me@example.com', d), [answerValue, pageValue, decisions]);
  await p.getByRole('button', { name: 'Show all steps' }).click();
  const seen = { start: await p.locator('[data-guide-start]').count(), open: await p.locator('[data-guide-open]').count() };
  await p.close();
  return seen;
}

test('REQ-535: Start and Open show with decisions on and a page that records', async () => {
  assert.deepEqual(await rendered(answer([600, 300, 100]), page('driver_breakdown'), true), { start: 1, open: 1 });
});

test('REQ-535: Genie-only mode (decisions off) shows Open and no Start', async () => {
  assert.deepEqual(await rendered(answer([600, 300, 100]), page('driver_breakdown'), false), { start: 0, open: 1 });
});

test('REQ-535: a page that records nothing shows Open and no Start', async () => {
  assert.deepEqual(await rendered(answer([600, 300, 100]), { id: 'p1', kind: 'x' }, true), { start: 0, open: 1 });
});

test('REQ-535: rows with no record key show neither button', async () => {
  const noKeys = { ...answer([600, 300, 100]), rows: answer([600, 300, 100]).rows.map(({ record_key, ...r }) => r) };
  assert.deepEqual(await rendered(noKeys, page('driver_breakdown'), true), { start: 0, open: 0 });
});
