// c19 REQ-464 / REQ-557 (Amr: "when user choose to run the value for multiple use cases the box for the value needs to animate with glowing
// color that this use case is being clcuated"). TEST-GAP fill: the code meets it on 7a60eef90; this pins the visible outcome.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'bulk-glow-'));
const outfile = path.join(dir, 'box.cjs');
await build({
  stdin: { contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as ValueBox } from './src/components/ValueBox.jsx'; export { ValueBulkBar } from './src/components/ValueBulkBar.jsx';",
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx' },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const bundle = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });
const box = (props) => bundle.renderToStaticMarkup(bundle.createElement(bundle.ValueBox, props));
const yearly = { verb: 'INCREASE REVENUE', period: 'Per Year', estimated: true, entries: [{ kind: 'money', unit: 'USD', amount: 15e6 }] };

test('a value box the bulk run is calculating glows, in every state the box can be in, and stops when done', () => {
  for (const props of [{ canCalculate: true, onCalculate: () => {} }, { yearly }]) {
    assert.match(box({ ...props, calculating: true }), /data-value-box=""[^>]*data-value-calculating="on"|data-value-calculating="on"[^>]*data-value-box=""/, JSON.stringify(Object.keys(props)));
    assert.doesNotMatch(box({ ...props, calculating: false }), /data-value-calculating/);
  }
});

test('the glow is an animated accent box shadow, a static ring when motion is reduced', () => {
  const css = readFileSync(new URL('../../src/index.css', import.meta.url), 'utf8');
  const rule = /\[data-value-calculating="on"\]\s*\{([^}]*)\}/.exec(css)?.[1] || '';
  const name = /animation:\s*([\w-]+)[^;]*infinite/.exec(rule)?.[1];
  assert.ok(name, `an infinite animation on the calculating box: ${rule}`);
  assert.match(css, new RegExp(`@keyframes ${name}\\s*\\{[\\s\\S]*?box-shadow`), 'the keyframes animate a glow');
  assert.match(css, /prefers-reduced-motion: reduce\)\s*\{\s*\[data-value-calculating="on"\][^}]*box-shadow/);
});

test('the Review list passes the bulk run working rows to the value box', () => {
  const page = readFileSync(new URL('../../src/pages/ResultsPage.jsx', import.meta.url), 'utf8');
  assert.match(page, /calculating:\s*Boolean\(tid && bulkWorking\.has\(tid\)\)/);
  assert.match(page, /bulkWorking = useMemo\(\(\) => new Set\([^\n]*state === 'working'/);
});

// REQ-467 (Amr: "remove the calculate for all, user just can go and quick click"): the bulk bar offers Calculate value only for the ticked
// use cases (REQ-784 brought it back as "for N"), never a Calculate-for-all, and the run shows no global progress bar: each card glows instead.
test('the bulk bar says Calculate value for the ticked N, never for all, and the page has no global value progress bar', () => {
  const bar = bundle.renderToStaticMarkup(bundle.createElement(bundle.ValueBulkBar, { shown: 5, selected: 3, onSelectAll: () => {}, onClear: () => {}, onCalculate: () => {} }));
  assert.match(bar, /Calculate value for 3/);
  assert.doesNotMatch(bar, /for all|Calculate all|Calculate value for 5/i);
  const page = readFileSync(new URL('../../src/pages/ResultsPage.jsx', import.meta.url), 'utf8');
  assert.doesNotMatch(page, /data-bulk-bg/);
});
