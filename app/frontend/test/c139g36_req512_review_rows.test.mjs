// c139g36 REQ-512b, REQ-512d (Amr, features). Runs the real Review row and run box through react-dom/server and checks what a person sees.
// Each check is a function over the rendered markup (and the page source), proved on the real output (must-keep) and on a planted
// regression of it (must-fail), so a check that cannot fail cannot pass.
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'c139g36-'));
await build({
  stdin: { contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server';
    export { default as UseCaseRow } from './src/components/results/UseCaseRow.jsx'; export { default as RunHeader } from './src/components/results/RunHeader.jsx';`,
    resolveDir: root, loader: 'js' },
  bundle: true, platform: 'node', format: 'cjs', outfile: path.join(dir, 'b.cjs'), logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty', '.js': 'jsx' },
});
const b = createRequire(import.meta.url)(path.join(dir, 'b.cjs'));
const html = (C, props) => b.renderToStaticMarkup(b.createElement(C, props));
const pageSrc = readFileSync(path.join(root, 'src/pages/ResultsPage.jsx'), 'utf8');

const UC = { No: 'N01-U01', Name: 'Reduce churn', Statement: 'Find customers likely to leave', inspire_score: '7.4' };
const row = (extra = {}) => html(b.UseCaseRow, { uc: UC, index: 0, onRename() {}, onImplement() {}, onGenerateDocs() {}, canCalculate: true, onCalculate() {}, yearly: null, ...extra });
const VALUE = { totals: [{ currency: 'USD', amount: 6700000, calculated: 3200000, estimated: 3500000 }], n: 6, n_calculated: 1, n_estimated: 2, n_none: 3, by_verb: [] };
const header = (extra = {}) => html(b.RunHeader, { title: 'Quarterly review run', business: 'Acme', dateText: '1 Dec', stats: [], value: VALUE, counts: { mvps: 0 }, onChangeRun() {}, ...extra });

// REQ-512b: name, then the pencil edit icon, then the row actions (Build MVP, Strategy Docs), then the score box and the Calculate value box;
// the run header shows the total value.
const at = (h, re) => { const m = re.exec(h); return m ? m.index : -1; };
function check512b(rowHtml, headerHtml) {
  const name = at(rowHtml, /data-row-name/);
  const pencil = at(rowHtml, /aria-label="[^"]*(?:Edit|Rename)[^"]*"/i);
  const build = at(rowHtml, /Build MVP/);
  const docs = at(rowHtml, /Strategy Docs/);
  const score = at(rowHtml, /data-score-box/);
  const value = at(rowHtml, /Calculate value/);
  const order = [name, pencil, build, docs, score, value];
  if (order.some((i) => i < 0)) return `missing piece (name,pencil,build,docs,score,value) at ${order}`;
  if (!(name < pencil && pencil < build && build < docs && docs < score && score < value)) return `wrong order ${order}`;
  if (!/data-run-total-value[\s\S]*\$6\.7M|data-run-total-value[\s\S]*6[.,]7/.test(headerHtml)) return 'run header shows no total value';
  return null;
}

test('REQ-512b must-keep: the real row and run header satisfy the ask', () => {
  assert.equal(check512b(row(), header()), null);
});

test('REQ-512b must-fail: each planted regression of the row or header is caught', () => {
  const good = row(); const head = header();
  assert.notEqual(check512b(row({ onRename: undefined }), head), null, 'no rename handler: no pencil icon');
  assert.notEqual(check512b(good.replace(/Build MVP/g, ''), head), null, 'Build MVP action removed');
  assert.notEqual(check512b(good.replace(/Strategy Docs/g, ''), head), null, 'Strategy Docs action removed');
  assert.notEqual(check512b(row({ canCalculate: false }), head), null, 'Calculate value box missing');
  assert.notEqual(check512b(good.replace(/data-score-box/g, 'x'), head), null, 'score box removed');
  assert.notEqual(check512b(good, head.replace(/data-run-total-value/g, 'x')), null, 'header total value removed');
  assert.notEqual(check512b(good, header({ value: null })), null, 'header with no total');
});

// REQ-512d: Review has no Build next; the run box holds the run name and the run total value.
function check512d(src, headerHtml) {
  if (/import[^\n]*BuildNext|<BuildNext|Build next/.test(src)) return 'Review still carries Build next';
  const box = /data-run-box[\s\S]*$/.exec(headerHtml)?.[0] || '';
  if (!box.includes('Quarterly review run')) return 'run box lacks the run name';
  if (!/data-run-total-value[\s\S]*6[.,]7/.test(box)) return 'run box lacks the run total value';
  return null;
}

test('REQ-512d must-keep: the real Review page has no Build next and the real run box shows run name and total value', () => {
  assert.equal(check512d(pageSrc, header()), null);
  assert.match(pageSrc, /<RunHeader\b/, 'the page mounts the run box');
});

test('REQ-512d must-fail: a Build next section, a nameless run box or a valueless one is caught', () => {
  assert.notEqual(check512d(`import BuildNext from '../components/BuildNext';\n${pageSrc}`, header()), null);
  assert.notEqual(check512d(`${pageSrc}\n<BuildNext />`, header()), null);
  assert.notEqual(check512d(pageSrc, header({ title: 'Other' })), null);
  assert.notEqual(check512d(pageSrc, header({ value: null })), null);
});
