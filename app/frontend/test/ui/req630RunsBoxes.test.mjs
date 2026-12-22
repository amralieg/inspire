import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'r630-'));
const outfile = path.join(dir, 'b.cjs');
await build({
  stdin: { contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { RunBoxes, OverallBand, RunSort } from './src/components/RunMetrics.jsx'; export { runsNewestFirst, runsByValue } from './src/lib/reviewFigures.js';",
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const b = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });
const html = (C, props) => b.renderToStaticMarkup(b.createElement(C, props));
const usd = (amount) => ({ totals: [{ currency: 'USD', amount, calculated: amount, estimated: 0 }], n_calculated: 1, n_estimated: 0, currency: 'USD' });
const stats = (h) => [...h.matchAll(/data-stat="([^"]+)"/g)].map((m) => m[1]);

test('each run line has three iconed boxes: Average score, Total value, Discovery cost saved', () => {
  const h = html(b.RunBoxes, { status: 'finished', score: 7.5, value: usd(2e6), valueKnown: true, uses: 4, mvps: 1, docs: 0 });
  assert.deepEqual(stats(h), ['Average score', 'Total value', 'Discovery cost saved']);
  assert.equal((h.match(/<svg/g) || []).length >= 3, true);
  for (const m of ['score', 'value', 'saved']) assert.match(h, new RegExp(`data-metric="${m}"`));
});

test('the overall band names overall average score, overall value and overall cost', () => {
  const runs = [{ uses: 2, mvps: 0, score: 8, value: usd(1e6) }, { uses: 2, mvps: 0, score: 6, value: usd(2e6) }, { uses: 5, mvps: 0, score: null, value: null }];
  const h = html(b.OverallBand, { runs, valueKnown: true, all: usd(3e6) });
  assert.deepEqual(stats(h), ['Overall average score', 'Overall value', 'Overall cost saved']);
  assert.match(h, /7\.0/);
  assert.match(h, /\$3(\.0)?M/);
});

test('sort by recent and by value', () => {
  const sessions = [
    { session_id: 'a', create_at: '2026-01-01T00:00:00Z' },
    { session_id: 'b', create_at: '2026-03-01T00:00:00Z' },
    { session_id: 'c', create_at: '2026-02-01T00:00:00Z' },
    { session_id: 'd', create_at: '2026-04-01T00:00:00Z' },
  ];
  const amount = { a: 900, b: 100, c: null, d: 500 };
  assert.deepEqual(b.runsNewestFirst(sessions).map((s) => s.session_id), ['d', 'b', 'c', 'a']);
  assert.deepEqual(b.runsByValue(sessions, (s) => amount[s.session_id]).map((s) => s.session_id), ['a', 'd', 'b', 'c']);
  const sort = html(b.RunSort, { sort: 'value', onSort() {} });
  assert.match(sort, /Recent/);
  assert.match(sort, /Value/);
});
