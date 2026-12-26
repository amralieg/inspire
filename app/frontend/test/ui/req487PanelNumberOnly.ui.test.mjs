import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'req487-'));
const outfile = path.join(dir, 'panel.cjs');
await build({
  stdin: {
    contents: `import { createElement } from 'react';
export { createElement } from 'react';
export { renderToStaticMarkup } from 'react-dom/server';
import { AllRunsValuePanel as Real } from './src/components/ValueTotalsPanel.jsx';
export { Real as AllRunsValuePanel };
export function BrokenAllRunsPanel({ reply }) {
  return createElement('div', null, createElement(Real, { reply }),
    createElement('table', null, createElement('tbody', null, (reply.runs || []).map((r) => createElement('tr', { key: r.session_id, 'data-all-runs-row': '' }, createElement('td', null, r.name))))));
}`,
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const bundle = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });

const value = (calculated, estimated) => ({ totals: [{ currency: 'USD', amount: calculated + estimated, calculated, estimated }], n: 3,
  n_calculated: calculated ? 1 : 0, n_estimated: estimated ? 1 : 0, n_measured: 0, n_none: 0, n_shared: 0 });
const NAMES = ['Acme', 'Beta Foods', 'Gamma'];
const runs = NAMES.map((name, i) => ({ session_id: String(i), name, ...value(1e6, 0), run_value: value(1e6, 0) }));
const reply = { runs, all: value(3e6, 0), truncated: false, cap: 20 };
const render = (component) => bundle.renderToStaticMarkup(bundle.createElement(component, { reply, total: 3 }));
const listsRuns = (html) => /<table|<tr[ >]|data-all-runs-row/.test(html) || NAMES.some((n) => html.includes(n));

test('REQ-487 planted: a panel that lists the runs is caught by the number-only check', () => {
  assert.equal(listsRuns(render(bundle.BrokenAllRunsPanel)), true);
});

test('REQ-487 must-keep: the real all-runs panel shows the one number and lists no run', () => {
  const html = render(bundle.AllRunsValuePanel);
  assert.equal(listsRuns(html), false);
  assert.match(html, /ALL RUNS/);
  assert.match(html, /\$3M/);
});
