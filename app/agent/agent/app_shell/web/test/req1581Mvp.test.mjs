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
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mvp-shell-'));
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

test('REQ-1581: the header shows the MVP badge with a small warning icon that opens the text', () => {
  const out = html('MvpBadge', { onOpen() {} });
  assert.match(out, /data-mvp-badge=""/);
  assert.ok(out.includes(`<span>${notice.badge}</span>`));
  assert.match(out, /<svg[^>]*data-mvp-icon=""/);
  const app = fs.readFileSync(path.join(WEB, 'src/App.jsx'), 'utf8');
  assert.match(app, /<b>\{app\.title\}<\/b><\/span>\s*<\/div>\s*<MvpBadge onOpen=\{\(\) => setMvp\('read'\)\} \/>/, 'the badge sits right after the app name');
  assert.match(app, /useState\(app\.mvp_acknowledged \? '' : 'first'\)/, 'a user who has not acknowledged sees the dialog on first open');
});

test('REQ-1581: the first-open dialog is blocking (checkbox, Continue disabled, no Close); the read-only one has Close only', () => {
  const first = html('MvpDialog', { firstOpen: true, onDone() {} });
  assert.ok(first.includes(notice.body) && first.includes(notice.checkbox) && first.includes(notice.title));
  assert.match(first, /<button[^>]*data-mvp-continue=""[^>]*disabled=""|<button[^>]*disabled=""[^>]*data-mvp-continue=""/);
  assert.doesNotMatch(first, /data-mvp-close/);
  const read = html('MvpDialog', { firstOpen: false, onDone() {} });
  assert.ok(read.includes(notice.body));
  assert.doesNotMatch(read, /type="checkbox"/);
  assert.match(read, /data-mvp-close=""[^>]*>Close</);
});
