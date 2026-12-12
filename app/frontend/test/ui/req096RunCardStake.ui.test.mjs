// REQ-096: each run card shows its value at stake, 'Not calculated' by default (no run value yet, or an empty one).
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'req096-'));
const outfile = path.join(dir, 'line.cjs');
await build({
  stdin: {
    contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { RunValueLine } from './src/components/ValueTotalsPanel.jsx';",
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const bundle = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });
const line = (value) => bundle.renderToStaticMarkup(bundle.createElement(bundle.RunValueLine, { value, compact: true }));

test('REQ-096: a run card with no run value yet reads Not calculated, not blank', () => {
  for (const value of [undefined, null, {}, { totals: [] }]) {
    const out = line(value);
    assert.match(out, /data-run-value-state="not-calculated"[^>]*>Not calculated</, JSON.stringify(value));
    assert.doesNotMatch(out, /data-run-value-box/);
  }
});

test('REQ-096: a run card with a total shows the amount in its value box, not Not calculated', () => {
  const out = line({ totals: [{ currency: 'USD', amount: 1500, calculated: 1500, estimated: 0 }], n: 1, n_calculated: 1, n_estimated: 0 });
  assert.match(out, /data-run-value-box/);
  assert.doesNotMatch(out, /Not calculated/);
});

test('REQ-096: every run card renders the run value line', () => {
  const src = readFileSync(path.join(root, 'src/pages/RunsPage.jsx'), 'utf8');
  assert.match(src, /<RunValueLine value=\{value\}/);
});
