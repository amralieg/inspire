import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'r1571-'));
const outfile = path.join(dir, 'b.cjs');
await build({
  stdin: {
    contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server';
      export { default as RunHeader } from './src/components/results/RunHeader.jsx';
      export * as valueBulk from './src/lib/valueBulk.js';`,
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const b = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });
const html = (C, props) => b.renderToStaticMarkup(b.createElement(C, props));

test('REQ-1571: the Review value total is marked provisional while this session value run or progressive build runs, finished runs too, steady once saved', () => {
  const s = b.valueBulk.valueTotalSettling;
  assert.equal(typeof s, 'function');
  assert.equal(s({ isProgressive: false, bulkRun: { sessionId: '7', running: true }, sessionId: 7 }), true);
  assert.equal(s({ isProgressive: false, bulkRun: { sessionId: '7', running: false }, sessionId: 7 }), false);
  assert.equal(s({ isProgressive: false, bulkRun: { sessionId: '8', running: true }, sessionId: 7 }), false);
  assert.equal(s({ isProgressive: true, bulkRun: null, sessionId: 7 }), true);
  assert.equal(s({ isProgressive: false, bulkRun: null, sessionId: 7 }), false);
});

test('REQ-1571: the run header shows the Provisional note on the value total only while live', () => {
  const value = { totals: [{ currency: 'USD', amount: 6.23e6, calculated: 6.23e6, estimated: 0 }], currency: 'USD', rates: {}, n: 2, n_calculated: 2, n_estimated: 0 };
  const base = { title: 'T', business: 'B', dateText: '', stats: [], counts: {}, value };
  assert.match(html(b.RunHeader, { ...base, live: true }), /data-run-value-live-note/);
  assert.doesNotMatch(html(b.RunHeader, { ...base, live: false }), /data-run-value-live-note/);
});

test('REQ-1571: while the run total is still being read the header says it is loading, never "Not calculated" read as final', () => {
  const base = { title: 'T', business: 'B', dateText: '', stats: [], counts: {}, live: false };
  const loading = html(b.RunHeader, { ...base, value: null, valueLoading: true });
  assert.match(loading, /data-run-value-state="loading"/);
  assert.doesNotMatch(loading, /Not calculated/);
  assert.match(html(b.RunHeader, { ...base, value: null }), /Not calculated/);
});
