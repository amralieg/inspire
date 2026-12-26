// REQ-300: the Permission Required dialog says its one instruction line as Amr worded it, in the component source.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const SRC = fs.readFileSync(new URL('../src/components/PermissionRequired.jsx', import.meta.url), 'utf8');

test('the one instruction line reads: Copy the text below and pass it on to your Databricks admin', () => {
  assert.match(SRC, /ADVANCED_LINE = 'Copy the text below and pass it on to your Databricks admin\.';/);
  assert.doesNotMatch(SRC, /send it to your Databricks admin/);
});

// REQ-206: Permission Required is dismissible. It hands onClose to the one modal, never drops the Close button, and the modal keeps
// its header in view while the body scrolls and Escape closes it.
const MODAL = fs.readFileSync(new URL('../src/components/ModalDialog.jsx', import.meta.url), 'utf8');
const USE_MODAL = fs.readFileSync(new URL('../src/components/useModal.js', import.meta.url), 'utf8');

test('Permission Required can be closed: onClose reaches the modal and the modal is not undismissible', () => {
  const tag = SRC.slice(SRC.indexOf('<ModalDialog'), SRC.indexOf('>', SRC.indexOf('<ModalDialog')) + 1);
  assert.match(tag, /onClose=\{onClose\}/);
  assert.doesNotMatch(tag, /dismissible=\{false\}/);
  assert.match(MODAL, /dismissible = true/);
});

test('the modal keeps its header in the viewport, scrolls its body, and closes on Escape', () => {
  assert.match(MODAL, /className=\{`modal-panel /);
  assert.match(/\.modal-panel\s*\{([^}]*)\}/.exec(fs.readFileSync(new URL('../src/index.css', import.meta.url), 'utf8'))?.[1] || '', /max-height: calc\(100dvh - 2rem\)/);
  assert.match(MODAL, /overflow-y-auto/);
  assert.match(USE_MODAL, /e\.key === 'Escape'/);
});
