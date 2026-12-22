// REQ-436: the edit panel says which number of a value is read from the data and which is an estimate. Renders the real ValueEditPanel.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'req436-'));
const outfile = path.join(dir, 'bundle.cjs');
await build({
  stdin: { contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as ValueEditPanel } from './src/components/ValueEditPanel.jsx';`, resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
  plugins: [{ name: 'modal', setup(bd) { bd.onResolve({ filter: /\/ModalDialog$/ }, () => ({ path: 'modal', namespace: 'stub' })); bd.onLoad({ filter: /.*/, namespace: 'stub' }, () => ({ contents: "export default function ModalDialog({ children }) { return children; }", loader: 'js' })); } }],
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const b = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });
const yearly = { verb: 'Save', total: { unit: 'USD', amount: 4000 }, parts: [{ id: 'cost_saving', label: 'Cost saved', amount: 4000, inputs: [
  { label: 'cases a year', kind: 'count', value: 200, source: 'data' }, { label: 'a case', kind: 'money', value: 20, source: 'assumption' }] }] };

test('REQ-436: each input of a value says whether it comes from the data or is an estimate', () => {
  const h = b.renderToStaticMarkup(b.createElement(b.ValueEditPanel, { yearly, text: '$4K', onKeep() {}, onRecalculate() {} }));
  assert.match(h, /data-input-source="data"[^>]*>[^<]*cases a year[\s\S]*?from your data/);
  assert.match(h, /data-input-source="estimate"[^>]*>[^<]*a case[\s\S]*?your estimate/);
});
