import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// REQ-1554 (Amr): the External factors step shows one plain question per option, each with a one-line "what this does", a clear Skip, and at most 3 choices.
// The REAL StepMacro component is bundled and rendered to HTML; a mutant is the same source changed in memory by the bundler (no file is written into src).
const root = new URL('../', import.meta.url).pathname;
const STEP = path.join(root, 'src/components/value/StepMacro.jsx');
const REAL_SRC = readFileSync(STEP, 'utf8');

async function render(mutate = (s) => s) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'req1554-'));
  const outfile = path.join(dir, 'step.cjs');
  try {
    await build({
      stdin: {
        contents: "import { createElement } from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import StepMacro from './src/components/value/StepMacro.jsx';\n"
          + "export const html = (props) => renderToStaticMarkup(createElement(StepMacro, props));",
        resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
      },
      plugins: [{ name: 'mutant', setup(b) { b.onLoad({ filter: /StepMacro\.jsx$/ }, () => ({ contents: mutate(REAL_SRC), loader: 'jsx', resolveDir: path.dirname(STEP) })); } }],
      bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
    });
    const lib = createRequire(import.meta.url)(outfile);
    return lib.html({ plan: { economic_factors: [{ id: 'f1', label: 'Consumer spending' }] }, onPlan() {}, get: async () => ({}), post: async () => ({}), page: 'macro:offer', onPage() {} });
  } finally { rmSync(dir, { recursive: true, force: true }); }
}

const count = (html, re) => (html.match(re) || []).length;
function violations(html) {
  const out = [];
  const choices = count(html, /data-macro-choice="/g);
  const questions = count(html, /<h3\b/g);
  const whats = [...html.matchAll(/data-what-this-does="[^"]*"[^>]*><b>What this does:<\/b>([^<]*)</g)];
  if (choices < 1 || choices > 3) out.push('choice-count');
  if (questions !== choices) out.push('one-question-per-option');
  if (whats.length !== questions) out.push('what-this-does-missing');
  if (whats.some((m) => m[1].trim().split(/\s+/).length > 25)) out.push('what-this-does-too-long');
  if (count(html, />Skip<\/button>/g) < 1) out.push('no-skip');
  if (/Keep my own estimates/.test(html)) out.push('unclear-skip-label');
  if (/data-marketplace-listings|data-marketplace-pick|<select\b/.test(html)) out.push('pickers-on-offer-page');
  return out;
}

test('REQ-1554 must-keep: the rendered offer page has no violation, with 2 choices and 2 questions', async () => {
  const html = await render();
  assert.deepEqual(violations(html), []);
  assert.equal(count(html, /data-macro-choice="/g), 2);
});

test('REQ-1554 must-fail: a third question added without a choice is caught (3 choices cannot hide behind 2 questions)', async () => {
  const bad = await render((s) => s.replace('<h3 className="flex items-center gap-2 text-base font-bold text-text-primary"><Store', '<h3>Extra question?</h3><h3 className="flex items-center gap-2 text-base font-bold text-text-primary"><Store'));
  assert.ok(violations(bad).includes('one-question-per-option'));
});

test('REQ-1554 must-fail: a fourth choice on the rendered page is caught', async () => {
  const bad = await render((s) => s.replace('<h3 className="flex items-center gap-2 text-base font-bold text-text-primary"><Store', '<i data-macro-choice="x" /><i data-macro-choice="y" /><h3 className="flex items-center gap-2 text-base font-bold text-text-primary"><Store'));
  assert.ok(violations(bad).includes('choice-count'));
});

test('REQ-1554 must-fail: a missing or long "what this does", and a missing or old-label Skip, are caught on the rendered page', async () => {
  assert.ok(violations(await render((s) => s.replaceAll('<b>What this does:</b>', '<b>Note:</b>'))).includes('what-this-does-missing'));
  assert.ok(violations(await render((s) => s.replace('adds public figures, like national spending, to check these factors.', 'word '.repeat(30)))).includes('what-this-does-too-long'));
  assert.ok(violations(await render((s) => s.replace('>Skip</button>', '>Keep my own estimates</button>'))).includes('no-skip'));
});

test('REQ-1554 must-fail: a data-team picker rendered on the offer page is caught', async () => {
  const bad = await render((s) => s.replace('<h3 className="flex items-center gap-2 text-base font-bold text-text-primary"><Store', '<MarketplacePick listings={[]} get={get} warehouseId={warehouseId} onPick={() => {}} /><h3 className="flex items-center gap-2 text-base font-bold text-text-primary"><Store'));
  assert.ok(violations(bad).includes('pickers-on-offer-page'));
});
