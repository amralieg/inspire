import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'r1554-'));
async function load(entry, name) {
  const outfile = path.join(dir, `${name}.cjs`);
  await build({ stdin: { contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as C } from ${JSON.stringify(entry)};`, resolveDir: root, loader: 'jsx', sourcefile: 'x.jsx' },
    bundle: true, platform: 'node', format: 'cjs', outfile, nodePaths: [path.join(root, 'node_modules')], logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' } });
  const b = createRequire(import.meta.url)(outfile);
  return (props) => b.renderToStaticMarkup(b.createElement(b.C, props));
}

const props = { plan: { economic_factors: [{ id: 'f1', label: 'Demand' }] }, onPlan() {}, get: async () => ({}), post: async () => ({}), inspireDatabase: 'main.x', warehouseId: 'w', page: 'macro:offer', onPage() {} };

function violations(html) {
  const out = [];
  const choices = (html.match(/data-macro-choice=/g) || []).length;
  if (choices < 1 || choices > 3) out.push('choice-count');
  const whats = (html.match(/data-what-this-does=/g) || []).length;
  const questions = (html.match(/<h3\b/g) || []).length;
  if (whats !== questions) out.push('what-this-does-missing');
  if (!/<button[^>]*>Skip<\/button>/.test(html)) out.push('no-skip');
  if (/<(?:select|input)\b/.test(html)) out.push('pickers-on-offer-page');
  return out;
}

test('REQ-1554 must-keep: the real External factors offer page renders at most 3 choices, a what-this-does per question, a Skip, no pickers', async () => {
  const html = (await load('./src/components/value/StepMacro.jsx', 'real'))(props);
  assert.deepEqual(violations(html), []);
});

test('REQ-1554 must-fail: a planted stand-in with four choices, no Skip and a picker is flagged', async () => {
  const stub = path.join(dir, 'Stub.jsx');
  writeFileSync(stub, `export default function Stub() { return <div><h3>Q</h3><button data-macro-choice="a">a</button><button data-macro-choice="b">b</button><button data-macro-choice="c">c</button><button data-macro-choice="d">d</button><select/></div>; }`);
  const html = (await load(stub, 'stub'))(props);
  const v = violations(html);
  for (const k of ['choice-count', 'what-this-does-missing', 'no-skip', 'pickers-on-offer-page']) assert.ok(v.includes(k), `${k} in ${v}`);
});
