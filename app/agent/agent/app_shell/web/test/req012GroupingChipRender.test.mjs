import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';

const SRC = path.resolve(import.meta.dirname, '..', 'src');
const GROUPING = { mode: 'columns', group_by: [{ column: 'channel', label: 'Channel' }, { column: 'return_reason', label: 'Return reason' }] };
const COLUMNS = { list: [
  { column: 'channel', type: 'multi_select', label: 'Channel', options: ['web', 'store'], grouping: true },
  { column: 'return_reason', type: 'multi_select', label: 'Return reason', options: ['late', 'damaged'], grouping: true },
  { column: 'category', type: 'multi_select', label: 'Category', options: ['a', 'b'] },
], tables: {} };

const renderWith = async (mutate) => {
  const copy = path.join(SRC, '__req012_FilterBar.jsx');
  fs.writeFileSync(copy, mutate(fs.readFileSync(path.join(SRC, 'FilterBar.jsx'), 'utf8')));
  const out = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'req012-')), 'r.mjs');
  try {
    await build({ bundle: true, write: true, outfile: out, format: 'esm', platform: 'node', jsx: 'automatic', logLevel: 'silent',
      banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
      stdin: { resolveDir: SRC, loader: 'jsx', contents: `import { renderToStaticMarkup } from 'react-dom/server';
        import F from './__req012_FilterBar.jsx';
        const props = { meta: [], columns: ${JSON.stringify(COLUMNS)}, pageId: 'p', state: { range: {}, sel: {} }, onState() {} };
        export const withGrouping = renderToStaticMarkup(<F {...props} grouping={${JSON.stringify(GROUPING)}} />);
        export const noGrouping = renderToStaticMarkup(<F {...props} grouping={{ mode: 'all', group_by: [] }} />);` } });
  } finally { fs.rmSync(copy, { force: true }); }
  return import(pathToFileURL(out).href);
};

test('REQ-012: the page shows a Grouped by chip naming the wizard grouping columns, the top bar offers those columns, and no chip without grouping', async () => {
  const r = await renderWith((s) => s);
  assert.match(r.withGrouping, /data-grouping[^>]*>Grouped by Channel, Return reason</);
  const top = (name) => new RegExp(`<div class="fld [^"]*"><span[^>]*><svg[^>]*>.*?</svg>${name}</span><button class="msel"`);
  assert.match(r.withGrouping, top('Channel'));
  assert.match(r.withGrouping, top('Return reason'));
  assert.doesNotMatch(r.noGrouping, /data-grouping/);
});

test('REQ-012 must-fail: a FilterBar that stops rendering the grouping chip is caught', async () => {
  const r = await renderWith((s) => s.replace('{grouped && <span', '{false && <span'));
  assert.doesNotMatch(r.withGrouping, /data-grouping/);
});
