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
