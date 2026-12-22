import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const dir = mkdtempSync(path.join(os.tmpdir(), 'section-help-'));
const outfile = path.join(dir, 'h.cjs');
await build({
  stdin: {
    contents: "export { createElement } from 'react'; export { renderToStaticMarkup } from 'react-dom/server'; export { default as PageHeader } from './src/components/ui/PageHeader.jsx';",
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const b = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });

test('REQ-015: a section header with help text shows a help icon that opens its tour', () => {
  const html = b.renderToStaticMarkup(b.createElement(b.PageHeader, { title: 'Start', help: 'Pick a run to see its totals.' }));
  assert.match(html, /data-section-help=""/);
  assert.match(html, /aria-label="Help: Start"/);
  assert.match(html, /aria-expanded="false"/);
});

test('REQ-015: a header with no help text shows no icon', () => {
  assert.doesNotMatch(b.renderToStaticMarkup(b.createElement(b.PageHeader, { title: 'Start' })), /data-section-help/);
});

test('REQ-015: the Start totals section mounts the help icon', async () => {
  const { readFileSync } = await import('node:fs');
  assert.match(readFileSync(new URL('../src/components/PortfolioCards.jsx', import.meta.url), 'utf8'), /<SectionHelp title="Totals across all runs"/);
});
