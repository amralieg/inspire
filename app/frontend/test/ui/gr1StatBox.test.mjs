// GR-1 (REQ-630, REQ-631): one shared StatBox; Amr: "make the boxes Red (value), Green (Discovery cost), Blue (score), and follow this all along".
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'gr1-'));
const outfile = path.join(dir, 'b.cjs');
await build({
  stdin: { contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as StatBox } from './src/components/StatBox.jsx'; export { default as RunHeader } from './src/components/results/RunHeader.jsx';",
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const b = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });
const html = (C, props) => b.renderToStaticMarkup(b.createElement(C, props));
const tag = (h, metric) => (h.match(new RegExp(`<[^>]*data-metric="${metric}"[^>]*>`)) || [''])[0];

test('1: StatCard is gone and StatBox is defined once', () => {
  const src = (f) => readFileSync(path.join(root, 'src', f), 'utf8');
  assert.doesNotMatch(src('components/results/ResultsBusiness.jsx'), /function StatCard/);
  assert.match(src('components/results/ResultsBusiness.jsx'), /StatBox/);
  assert.match(src('components/StatBox.jsx'), /export default function StatBox/);
});

test('2: StatBox metric sets data-metric, the token class and the icon; no metric is neutral', () => {
  const want = { score: ['info', 'lucide-gauge'], value: ['db-red', 'lucide-circle-dollar-sign'], saved: ['success', 'lucide-piggy-bank'] };
  for (const [metric, [token, icon]] of Object.entries(want)) {
    const h = html(b.StatBox, { label: 'X', value: '1', metric });
    assert.match(tag(h, metric), new RegExp(token), `${metric} box carries the ${token} token class`);
    assert.match(h, new RegExp(icon), `${metric} icon`);
  }
  const plain = html(b.StatBox, { label: 'X', value: '1' });
  assert.doesNotMatch(plain, /data-metric="(score|value|saved)"/);
  assert.match(html(b.StatBox, { label: 'X', value: null, context: 'No score yet', metric: 'score' }), />-<[\s\S]*No score yet/);
});

test('3: RunHeader value card is metric value, consultant card is metric saved', () => {
  const value = { totals: [{ currency: 'USD', amount: 1e6, calculated: 1e6, estimated: 0 }], n_calculated: 1, n_estimated: 0 };
  const h = html(b.RunHeader, { title: 'r', business: 'b', stats: [], value, counts: {}, roi: null, onChangeRun() {} });
  assert.match(h, /data-run-value=""[^>]*data-metric="value"|data-metric="value"[^>]*data-run-value=""/);
  assert.match(h, /data-consultant-saved=""[^>]*data-metric="saved"|data-metric="saved"[^>]*data-consultant-saved=""/);
});
