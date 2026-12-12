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
  assert.match(MODAL, /max-h-\[calc\(100dvh-2rem\)\]/);
  assert.match(MODAL, /overflow-y-auto/);
  assert.match(USE_MODAL, /e\.key === 'Escape'/);
});

// REQ-406: Amr asked for a Request access button on Permission Required (the RfA form), never a dead end. The button is not gated on
// a found destination (offerShown only chooses whether Advanced opens), so a workspace with no destination still offers the button.
test('REQ-406: the Request access button is rendered whenever there are statements, not only when a destination was found', () => {
  const line = SRC.split('\n').find((l) => l.includes('data-request-access=""'));
  assert.ok(line, 'the Request access button exists');
  assert.match(line, /asked\.length > 0/);
  assert.doesNotMatch(line, /offerShown|offer\b|offered/);
  assert.match(line, />\{requesting \? [\s\S]*: 'Request access'\}</);
});

// REQ-407: the Copy button stays beside Request access and copies exactly the GRANT statements text.
test('REQ-407: the Copy button stays and writes copyText(permissions) to the clipboard', () => {
  assert.match(SRC, /const text = copyText\(permissions\);/);
  assert.match(SRC, /navigator\.clipboard\.writeText\(text\)/);
  assert.match(SRC, /\{text && <button type="button" onClick=\{copy\} className=\{BUTTON\}>\{status === 'Copied' \? 'Copied' : 'Copy'\}<\/button>\}/);
});
