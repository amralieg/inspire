// REQ-594m: an info icon with the three disclaimers sits beside every headline value (run total, panel totals, stat box, exports).
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'value-info-'));
const outfile = path.join(dir, 'info.cjs');
await build({
  stdin: {
    contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { AllRunsValuePanel, RunValuePanel, RunValueLine } from './src/components/ValueTotalsPanel.jsx'; export { default as StatBox } from './src/components/StatBox.jsx'; export { VALUE_CAVEATS } from './src/lib/valueLabels.js';",
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const bundle = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });
const text = JSON.parse(readFileSync(path.join(root, '../backend/lib/valueDisclaimer.json'), 'utf8'));

const value = { totals: [{ currency: 'USD', amount: 5e6, calculated: 0, estimated: 5e6 }], n: 3, n_calculated: 0, n_estimated: 1, n_measured: 0, n_none: 0, n_shared: 0 };
const render = (el, props) => bundle.renderToStaticMarkup(bundle.createElement(el, props));
const three = (html) => { for (const t of [text.full, text.overlap, text.realised]) assert.ok(html.includes(t), `missing: ${t.slice(0, 40)}`); };

test('the run line, both panels and the value stat box each show a named info button that describes itself with the three disclaimers', () => {
  const html = {
    line: render(bundle.RunValueLine, { value }),
    run: render(bundle.RunValuePanel, { run: value, useCases: {}, nameOf: (id) => id }),
    all: render(bundle.AllRunsValuePanel, { reply: { runs: [], all: value, cap: 20 } }),
    box: render(bundle.StatBox, { label: 'Total value', metric: 'value', value: '$5.0M' }),
  };
  for (const [name, h] of Object.entries(html)) {
    assert.match(h, /<button[^>]*aria-label="About this value"[^>]*aria-describedby="([^"]+)"/, name);
    assert.match(h, /role="tooltip"/, name);
    three(h);
  }
});

test('no value, no info icon', () => {
  assert.doesNotMatch(render(bundle.StatBox, { label: 'Total value', metric: 'value', value: null }), /data-value-info/);
  assert.doesNotMatch(render(bundle.AllRunsValuePanel, { reply: { runs: [], all: { totals: [] }, cap: 20 } }), /data-value-info/);
});

test('the run review no longer prints the revenue note', () => {
  const h = render(bundle.RunValueLine, { value: { ...value, review: { ai_checked: true, reason: '', plausibility: 'scaled' } } });
  assert.doesNotMatch(h, /10% of revenue|no business size/);
});

test('the exports share the one paragraph', () => {
  assert.equal(bundle.VALUE_CAVEATS, [text.full, text.overlap, text.realised].join(' '));
});

// REQ-1388: a second click on a pinned info button must close the text even while the pointer or focus still holds it open (hot), else the click has no visible effect.
test('REQ-1388: clicking a pinned info button also clears the hover/focus hold so the text closes', () => {
  assert.match(readFileSync(path.join(root, 'src/components/ValueInfo.jsx'), 'utf8'), /setPinned\(!pinned\); if \(pinned\) setHot\(false\);/);
});
