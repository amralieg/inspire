import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WEB = path.join(HERE, '..');
const notice = JSON.parse(fs.readFileSync(path.join(WEB, '../../../../shared/mvp_notice.json'), 'utf8'));
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mvp-text-'));
const outfile = path.join(dir, 'm.cjs');
await build({
  stdin: {
    contents: ["export { createElement } from 'react';", "export { renderToStaticMarkup } from 'react-dom/server';", "export { MvpBadge, MvpDialog } from './src/MvpNotice.jsx';"].join('\n'),
    resolveDir: WEB, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const lib = createRequire(import.meta.url)(outfile);
fs.rmSync(dir, { recursive: true, force: true });
const html = (type, props) => lib.renderToStaticMarkup(lib.createElement(lib[type], props));

test('REQ-1581: the badge is plain text with the title, not a control', () => {
  const out = html('MvpBadge', {});
  assert.ok(out.includes(`<span>${notice.badge}</span>`));
  assert.doesNotMatch(out, /<button|tabindex|role=|onclick/i);
  assert.match(out, new RegExp(`title="${notice.title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}"`));
});

test('REQ-1581: the notice opens from Settings, not from the top bar', () => {
  const page = fs.readFileSync(path.join(WEB, 'src/Page.jsx'), 'utf8');
  assert.match(page, /<button[^>]*data-mvp-open[^>]*onClick=\{chrome\?\.onMvp\}/);
  const app = fs.readFileSync(path.join(WEB, 'src/App.jsx'), 'utf8');
  assert.match(app, /onMvp: \(\) => setMvp\('read'\)/);
});
