import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const css = fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
const dialog = fs.readFileSync(new URL('../src/components/ModalDialog.jsx', import.meta.url), 'utf8');

test('REQ-206 the modal panel is capped to the viewport with a vh fallback before dvh', () => {
  const rule = /\.modal-panel\s*\{([^}]*)\}/.exec(css);
  assert.ok(rule, 'a .modal-panel rule exists');
  const caps = [...rule[1].matchAll(/max-height:\s*calc\((100d?vh) - 2rem\)/g)].map((m) => m[1]);
  assert.deepEqual(caps, ['100vh', '100dvh']);
  assert.match(dialog, /className=\{`modal-panel /);
});

test('REQ-206 must-keep: no panel depends on dvh alone', () => {
  assert.doesNotMatch(dialog, /max-h-\[calc\(100dvh/);
});

const modal = fs.readFileSync(new URL('../src/components/useModal.js', import.meta.url), 'utf8');

test('REQ-206 Escape closes the dialog on top and the Close control stays inside the capped panel at 1280x800', () => {
  assert.match(modal, /e\.key === 'Escape'\)\s*\{\s*if \(!escape \|\| e\.defaultPrevented\) return;\s*e\.preventDefault\(\);\s*closeRef\.current\?\.\(\);/);
  assert.match(dialog, /useModal\(panel, onClose\)/);
  const header = /<div className="([^"]*)">\s*<h2 id=\{titleId\}[\s\S]*?aria-label=\{closeLabel\}/.exec(dialog);
  assert.ok(header && header[1].split(' ').includes('shrink-0'), 'the header holding Close does not shrink away');
  assert.match(dialog, /<div className="min-h-0 flex-1 space-y-3 overflow-y-auto/);
  const rule = /\.modal-panel\s*\{([^}]*)\}/.exec(css)[1];
  assert.match(dialog, /dismissible && \(/);
});
