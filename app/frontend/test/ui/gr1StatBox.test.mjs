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
  assert.match(html(b.StatBox, { label: 'X', value: null, context: 'No score yet', metric: 'score' }), /-[\s\S]*No score yet/);
});

test('3: RunHeader value card is metric value, consultant card is metric saved', () => {
  const value = { totals: [{ currency: 'USD', amount: 1e6, calculated: 1e6, estimated: 0 }], n_calculated: 1, n_estimated: 0 };
  const h = html(b.RunHeader, { title: 'r', business: 'b', stats: [], value, counts: {}, roi: null, onChangeRun() {} });
  assert.match(h, /data-run-value=""[^>]*data-metric="value"|data-metric="value"[^>]*data-run-value=""/);
  assert.match(h, /data-consultant-saved=""[^>]*data-metric="saved"|data-metric="saved"[^>]*data-consultant-saved=""/);
});

test('4: T-659-01 the Discovery cost figure on the Review card is a button that opens the hours breakdown', () => {
  const h = html(b.RunHeader, { title: 'r', business: 'b', stats: [], value: null, counts: { use_cases: 1, mvps: 0 }, roi: null, onChangeRun() {} });
  assert.match(h, /<button[^>]*data-consultant-open=""[^>]*aria-expanded="false"/);
  const src = readFileSync(path.join(root, 'src/components/RunMetrics.jsx'), 'utf8');
  assert.match(src, /data-saved-open[\s\S]*ConsultantHours counts/, 'the Discovery cost saved box opens ConsultantHours');
});

test('5: T-651-01 the value box Edit control shows the text Edit and meets 4.5:1', () => {
  const src = readFileSync(path.join(root, 'src/components/ValueBox.jsx'), 'utf8');
  const btn = (src.match(/<button[^>]*data-value-edit[\s\S]*?<\/button>/) || [''])[0];
  assert.match(btn, /<Pencil[^>]*\/>Edit\s*<\/button>/, 'icon plus visible Edit');
  assert.match(btn, /bg-surface/); assert.match(btn, /!text-text-primary/);
  const css = readFileSync(path.join(root, 'src/index.css'), 'utf8');
  const hex = (k) => css.match(new RegExp(`--t-${k}:\\s*(#[0-9A-Fa-f]{6})`))[1];
  const lum = (h) => { const c = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
  const [a, z] = [lum(hex('text-primary')), lum(hex('surface'))].sort((x, y) => y - x);
  assert.ok((a + 0.05) / (z + 0.05) >= 4.5);
});

test('REQ-616: the About this value icon on a run card can be clicked (its pointer-events wrapper lets it through, like the saved box)', () => {
  const src = readFileSync(path.join(root, 'src/pages/ChoosePage.jsx'), 'utf8');
  const aside = (src.match(/<div data-run-aside=""[^>]*className="([^"]*)"/) || [, ''])[1];
  assert.match(aside, /pointer-events-none/, 'the aside lets the card button under it take clicks');
  assert.match(aside, /\[&_\[data-saved-open\]\]:pointer-events-auto/, 'the saved box stays clickable');
  assert.match(aside, /\[&_\[data-value-info\]\]:pointer-events-auto/, 'the info icon is clickable and shows its text on hover');
});
