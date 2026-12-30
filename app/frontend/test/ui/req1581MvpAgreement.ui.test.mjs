import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
import { mkdtempSync, rmSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const root = new URL('../../', import.meta.url).pathname;
const notice = JSON.parse(fs.readFileSync(new URL('../../../shared/mvp_notice.json', import.meta.url), 'utf8'));
const src = (rel) => fs.readFileSync(new URL(rel, import.meta.url), 'utf8');
const dir = mkdtempSync(path.join(os.tmpdir(), 'mvp-agree-'));
const outfile = path.join(dir, 'm.cjs');
await build({
  stdin: {
    contents: [
      "export { createElement, Fragment } from 'react';",
      "export { renderToStaticMarkup } from 'react-dom/server';",
      "export { MvpAgreementParts } from './src/components/MvpAgreementDialog.jsx';",
    ].join('\n'),
    resolveDir: root, loader: 'jsx', sourcefile: 'entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' },
});
const lib = createRequire(import.meta.url)(outfile);
rmSync(dir, { recursive: true, force: true });

const view = (agreed) => { const p = lib.MvpAgreementParts({ agreed, onAgree() {}, onCancel() {}, onConfirm() {} }); return lib.createElement(lib.Fragment, null, p.body, p.footer); };

test('REQ-1581: the agreement carries the decided text and Open app is disabled until the box is ticked', () => {
  assert.equal(notice.title, 'This is an MVP');
  const html = lib.renderToStaticMarkup(view(false));
  assert.ok(html.includes(notice.body), 'the body text');
  assert.ok(html.includes(notice.checkbox), 'the checkbox text');
  assert.match(html, /<button[^>]*data-mvp-open=""[^>]*disabled=""[^>]*>Open app<\/button>|<button[^>]*disabled=""[^>]*data-mvp-open=""[^>]*>Open app<\/button>/);
  const ticked = lib.renderToStaticMarkup(view(true));
  assert.doesNotMatch(ticked, /<button[^>]*data-mvp-open=""[^>]*disabled=""|<button[^>]*disabled=""[^>]*data-mvp-open=""/, 'ticked: Open app is enabled');
});

test('REQ-1581: every Open MVP button goes through the agreement', () => {
  assert.match(src('../../src/components/ImplementCardActions.jsx'), /gate\(onOpen\)\(\)/);
  assert.match(src('../../src/components/results/UseCaseRow.jsx'), /mvpGate\.gate\(build\.run\)/);
  assert.match(src('../../src/pages/ImplementPage.jsx'), /onClick=\{mvpGate\.gate\(onOpenDemoMvp\)\}/);
});

const gateDir = mkdtempSync(path.join(os.tmpdir(), 'mvp-gate-'));
const gateOut = path.join(gateDir, 'g.cjs');
const fakeReact = {
  name: 'fake-react',
  setup(b) {
    b.onResolve({ filter: /^(react|fake-react)$/ }, (a) => (a.path === 'fake-react' || a.importer.endsWith('MvpAgreementDialog.jsx')) ? { path: 'fake-react', namespace: 'fake' } : null);
    b.onLoad({ filter: /.*/, namespace: 'fake' }, () => ({
      loader: 'js',
      contents: "let slots=[],i=0;exports.begin=()=>{i=0};exports.useId=()=>'id';exports.useState=(init)=>{const k=i++;if(!(k in slots))slots[k]=init;return [slots[k],(v)=>{slots[k]=typeof v==='function'?v(slots[k]):v}]};",
    }));
  },
};
await build({
  stdin: {
    contents: "export { useMvpGate } from './src/components/MvpAgreementDialog.jsx';\nexport { begin } from 'fake-react';",
    resolveDir: root, loader: 'jsx', sourcefile: 'gate-entry.jsx',
  },
  bundle: true, platform: 'node', format: 'cjs', outfile: gateOut, logLevel: 'silent', jsx: 'automatic', loader: { '.css': 'empty' }, plugins: [fakeReact],
});
const gateLib = createRequire(import.meta.url)(gateOut);
rmSync(gateDir, { recursive: true, force: true });

test('REQ-1581: clicking an Open MVP button only opens the agreement; the app opens after Open app, never on Cancel', () => {
  let opened = 0;
  const run = () => { opened += 1; };
  gateLib.begin();
  let g = gateLib.useMvpGate();
  assert.equal(g.dialog, null, 'no dialog before any click');
  g.gate(run)();
  assert.equal(opened, 0, 'the click must not open the MVP directly');
  gateLib.begin();
  g = gateLib.useMvpGate();
  assert.ok(g.dialog, 'the agreement dialog is shown after the click');
  g.dialog.props.onCancel();
  assert.equal(opened, 0, 'Cancel never opens the MVP');
  gateLib.begin();
  g = gateLib.useMvpGate();
  assert.equal(g.dialog, null, 'Cancel closes the dialog');
  g.gate(run)();
  gateLib.begin();
  g = gateLib.useMvpGate();
  g.dialog.props.onConfirm();
  assert.equal(opened, 1, 'Open app runs the action exactly once');
  gateLib.begin();
  assert.equal(gateLib.useMvpGate().dialog, null, 'dialog closes after Open app');
});
