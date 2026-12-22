import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'req481-'));
const outfile = path.join(dir, 'bundle.cjs');
await build({
  stdin: {
    contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server';
export { default as MvpValuePanel } from './src/components/MvpValuePanel.jsx';`,
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  plugins: [{ name: 'stub-reads', setup(pb) {
    pb.onLoad({ filter: /MvpValuePanel\.jsx$/ }, (a) => ({ loader: 'jsx', contents: readFileSync(a.path, 'utf8')
      .replace('useValueRead(apiFetch', 'globalThis.__req481.read(apiFetch').replace('useCalculatedValues({', 'globalThis.__req481.calc({') }));
  } }],
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty', '.json': 'json' },
});
const b = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });

const ID = 'N01-U01';
const yearly = { verb: 'REDUCE COST', currency: 'USD', calculated: true, estimated: false, total: { unit: 'USD', amount: 2e6 }, parts: [] };
function panel(summary, saved) {
  globalThis.__req481 = {
    read: () => ({ run: { totals: [] }, use_cases: summary ? { [ID]: summary } : {} }),
    calc: () => ({ byId: saved ? { [ID]: saved } : {}, loaded: true, savedOf: () => saved || null, run: async () => ({}), undo: async () => ({}) }),
  };
  const uc = { id: ID, Name: 'Reduce review time', 'Tables Involved': 'main.s.cases' };
  return b.renderToStaticMarkup(b.createElement(b.MvpValuePanel, { uc, sessionId: '7', settings: { inspireDatabase: 'main.inspire', warehouseId: 'w' }, apiFetch: async () => ({}), apiPostJson: async () => ({}), measure: null }));
}

test('REQ-481 must-fail: the Build wizard value panel with a calculated dollar value shows the full disclaimer once', () => {
  const html = panel({ status: 'calculated', verb: 'REDUCE COST', amount: 2e6, currency: 'USD' }, { version: 2, answers: { shape: 2, currency: 'USD', calculated: true }, yearly });
  assert.equal((html.match(/data-value-disclaimer/g) || []).length, 1);
  assert.match(html, /estimated or calculated value, not a promised value/i);
});

test('REQ-481 must-keep: the panel with no value shows no disclaimer', () => {
  assert.equal((panel(null, null).match(/data-value-disclaimer/g) || []).length, 0);
});
