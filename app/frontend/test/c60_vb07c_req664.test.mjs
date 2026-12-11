// c60 vb07c (REQ-664): "trying to download pptx throws error that goes behind the wizard". A file problem (download or view failing) must paint above the
// Generate documents dialog, and a problem raised inside the dialog must render inside it.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const read = (p) => fs.readFileSync(new URL(p, import.meta.url), 'utf8');
const layer = (css, name) => Number(new RegExp(`--z-index-${name}:\\s*(\\d+)`).exec(css)?.[1]);

test('REQ-664: the file-problem banner is on the toast layer, above the modal overlay and dialog layers', () => {
  const css = read('../src/index.css');
  const results = read('../src/pages/ResultsPage.jsx');
  const banner = /data-file-problem=""[^>]*className="([^"]*)"/.exec(results);
  assert.ok(banner, 'the file-problem banner exists in ResultsPage.jsx');
  assert.match(banner[1], /\bz-toast\b/, 'the banner uses z-toast');
  assert.match(banner[1], /\bfixed\b/);
  assert.ok(layer(css, 'toast') > layer(css, 'overlay'), 'toast layer is above the overlay');
  assert.ok(layer(css, 'toast') > layer(css, 'dialog'), 'toast layer is above the dialog');
  assert.match(read('../src/components/ModalDialog.jsx'), /fixed inset-0 z-overlay/, 'the wizard modal sits on the overlay layer');
});

test('REQ-664: a problem raised inside the Generate documents dialog renders inside it, as an alert', () => {
  const dlg = read('../src/components/GenerateDocsDialog.jsx');
  const modal = dlg.slice(dlg.indexOf('<ModalDialog'), dlg.indexOf('</ModalDialog>'));
  assert.match(modal, /\{problem && <p role="alert" data-docs-problem=""/, 'the problem alert is a child of the ModalDialog');
});
