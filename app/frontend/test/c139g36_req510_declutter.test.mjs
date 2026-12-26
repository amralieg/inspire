// c139g36 REQ-510 (Amr, feature): declutter the existing pages: one main action, extras behind one More menu, no function lost.
// Runs the real Review row through react-dom/server and reads the owning page sources; each check is proved on the real code (must-keep)
// and on a planted regression of it (must-fail).
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, readFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'c139g36b-'));
await build({
  stdin: { contents: `export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server';
    export { default as UseCaseRow } from './src/components/results/UseCaseRow.jsx'; export { default as MoreMenu } from './src/components/ui/MoreMenu.jsx';`,
    resolveDir: root, loader: 'js' },
  bundle: true, platform: 'node', format: 'cjs', outfile: path.join(dir, 'b.cjs'), logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty', '.js': 'jsx' },
});
const b = createRequire(import.meta.url)(path.join(dir, 'b.cjs'));
const html = (C, props) => b.renderToStaticMarkup(b.createElement(C, props));
// What keeps the extras off each page today (later asks REQ-1546 and REQ-545 changed the Monitor and Build screens, which are not listed): a More menu, or one More-named disclosure.
const PAGE_MECHANISM = { 'src/pages/ChoosePage.jsx': /<MoreMenu\b/, 'src/pages/ResultsPage.jsx': /aria-controls="review-more-filters"/, 'src/pages/LaunchPage.jsx': /data-wiz-more-settings/ };
const PAGES = Object.keys(PAGE_MECHANISM);
const read = () => Object.fromEntries(PAGES.map((p) => [p, readFileSync(path.join(root, p), 'utf8')]));

const UC = { No: 'N01-U01', Name: 'Reduce churn', Statement: 'Find customers likely to leave' };
const LINKS = [{ label: 'Open notebook', url: 'https://x.example/a' }, { label: 'Open dashboard', url: 'https://x.example/b' }];
const row = (index, extra = {}) => html(b.UseCaseRow, { uc: UC, index, onRename() {}, onImplement() {}, onGenerateDocs() {}, assetLinks: LINKS, ...extra });
const count = (h, re) => (h.match(re) || []).length;

// One main action per row (only the first row's Build MVP is the red primary), the extra links behind one More menu, nothing lost.
function check510(first, second, sources) {
  if (count(first, /data-variant="primary"/g) !== 1) return `first row has ${count(first, /data-variant="primary"/g)} primary actions`;
  if (count(second, /data-variant="primary"/g) !== 0) return 'a later row also shows a primary action';
  for (const h of [first, second]) {
    if (count(h, /data-row-more/g) !== 1) return 'extra links are not behind exactly one More menu';
    if (/Open notebook|Open dashboard/.test(h)) return 'an extra link is shown inline, not behind More';
    if (!/Build MVP/.test(h) || !/Strategy Docs/.test(h)) return 'a main function was lost';
  }
  for (const [p, s] of Object.entries(sources)) if (!PAGE_MECHANISM[p].test(s)) return `${p} has no More menu`;
  return null;
}

test('REQ-510 must-keep: real rows and the owning pages are decluttered', () => {
  assert.equal(check510(row(0), row(1), read()), null);
});

test('REQ-510 must-fail: each planted clutter regression is caught', () => {
  const first = row(0); const second = row(1); const src = read();
  assert.notEqual(check510(first, row(1).replace('data-variant="secondary"', 'data-variant="primary"'), src), null, 'two primary actions');
  assert.notEqual(check510(first.replace('data-variant="primary"', 'data-variant="secondary"'), second, src), null, 'no primary action');
  assert.notEqual(check510(row(0, { assetLinks: [] }), second, src), null, 'More menu gone');
  assert.notEqual(check510(first.replace(/data-row-more/, 'x') + '<a>Open notebook</a>', second, src), null, 'link moved inline');
  assert.notEqual(check510(first.replace(/Strategy Docs/g, ''), second, src), null, 'a function lost');
  for (const p of PAGES) assert.notEqual(check510(first, second, { ...src, [p]: src[p].replace(new RegExp(PAGE_MECHANISM[p].source, 'g'), 'removed') }), null, `${p} loses More`);
});

test('REQ-510 must-keep: the shared More menu is one closed "More" button with a menu popup', () => {
  const h = html(b.MoreMenu, { label: 'More', items: [{ label: 'A', onSelect() {} }] });
  assert.match(h, /aria-haspopup="menu"/); assert.match(h, /aria-expanded="false"/); assert.doesNotMatch(h, /role="menuitem"/);
  assert.equal(count(h, /<button/g), 1);
});
