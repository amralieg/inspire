import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const outfile = path.join(mkdtempSync(path.join(os.tmpdir(), 'dom647-')), 'd.cjs');
await build({
  stdin: { contents: "import React from 'react'; import { renderToStaticMarkup } from 'react-dom/server'; import Step from './src/components/startWizard/DomainsStep.jsx'; export { React, renderToStaticMarkup, Step };", resolveDir: root, loader: 'jsx' },
  outfile, bundle: true, platform: 'node', format: 'cjs', jsx: 'automatic', loader: { '.js': 'jsx' }, logLevel: 'error',
});
const { React, renderToStaticMarkup, Step } = createRequire(import.meta.url)(outfile);

test('REQ-647: a domain tile has a cross to remove it, merge and split icons, a count, and an add tile', () => {
  const draft = { tables: [{ name: 'a.b.t1' }, { name: 'a.b.t2' }], domains: [{ name: 'Alpha', tables: ['a.b.t1'], subdomains: [] }, { name: 'Beta', tables: ['a.b.t2'], subdomains: [] }] };
  const html = renderToStaticMarkup(React.createElement(Step, { draft, setDraft() {}, settings: {}, onReady() {} }));
  const remove = html.match(/<button[^>]*aria-label="Remove Alpha"[^>]*>(.*?)<\/button>/s);
  assert.ok(remove, 'remove button on the tile');
  assert.match(remove[1], /lucide-x\b/);
  assert.match(html, /aria-label="Merge Alpha"/);
  assert.match(html, /aria-label="Split Alpha"/);
  assert.match(html, /1 table/);
  assert.match(html, /aria-label="Add domain"/);
});
