import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const wizard = path.join(root, 'src/components/valueWizard');
const real = (name) => readFileSync(path.join(wizard, name), 'utf8');
const load = async (name, source) => {
  const dir = mkdtempSync(path.join(root, 'node_modules', '.r492-'));
  const copy = path.join(wizard, `.r492-${path.basename(dir)}.jsx`);
  writeFileSync(copy, source);
  try {
    await build({ entryPoints: [copy], bundle: true, platform: 'node', format: 'cjs', outfile: path.join(dir, 'b.cjs'), logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty', '.js': 'jsx' }, packages: 'external' });
  } finally { rmSync(copy, { force: true }); }
  return createRequire(import.meta.url)(path.join(dir, 'b.cjs')).default;
};
const { createElement: h } = createRequire(import.meta.url)('react');
const { renderToStaticMarkup } = createRequire(import.meta.url)('react-dom/server');

const meter = (C, level) => renderToStaticMarkup(h(C, { level }));
const driver = { id: 'rate', asks: [{ id: 'count', label: 'orders', source: 'typed' }, { id: 'unit', label: 'dollars each', source: 'typed' }] };
const diagram = (C) => renderToStaticMarkup(h(C, { driver, inputs: { count: 10, unit: 5 }, currency: 'USD', amount: '$50' }));

test('REQ-495: the confidence meter lights steps up to the chosen level and shows nothing without one', async () => {
  const C = await load('ConfidenceMeter.jsx', real('ConfidenceMeter.jsx'));
  assert.equal((meter(C, 'High').match(/data-on/g) || []).length, 3);
  assert.equal((meter(C, 'low').match(/data-on/g) || []).length, 1);
  assert.match(meter(C, 'medium'), /medium confidence/);
  assert.equal(meter(C, ''), '');
  const planted = await load('ConfidenceMeter.jsx', real('ConfidenceMeter.jsx').replace("{...(i <= at ? { 'data-on': '' } : {})}", ''));
  assert.notEqual((meter(planted, 'High').match(/data-on/g) || []).length, 3, 'a meter that lights no step is caught');
});

test('REQ-492: the formula diagram draws one box per input joined into the result box', async () => {
  const C = await load('FormulaDiagram.jsx', real('FormulaDiagram.jsx'));
  const html = diagram(C);
  assert.equal((html.match(/data-diagram-input=/g) || []).length, 2);
  assert.match(html, /data-diagram-result=""[^>]*>\$50</);
  const planted = await load('FormulaDiagram.jsx', real('FormulaDiagram.jsx').replace('data-diagram-result=""', ''));
  assert.doesNotMatch(diagram(planted), /data-diagram-result/, 'a diagram without its result box is caught');
});
