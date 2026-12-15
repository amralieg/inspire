// REQ-616 (fix616f): every one of the 26 reviewed NO-EFFECT controls has a class, and an unreviewed no-op stays a defect.
import test from 'node:test'; import assert from 'node:assert/strict';
import { classifyNoop, CLASSIFIED_26, NOOP_CLASSES } from '../walk616_classes.mjs';
test('26 controls classified, every no-op class is documented', () => {
  assert.equal(Object.keys(CLASSIFIED_26).length, 26);
  for (const c of Object.values(CLASSIFIED_26)) assert.ok(c === 'EFFECT' || NOOP_CLASSES[c], c);
});
test('classifyNoop maps each page state to its class', () => {
  assert.equal(classifyNoop({ ownAria: 'aria-current=page', tag: 'button' }), 'CURRENT-PAGE');
  assert.equal(classifyNoop({ ownAria: 'aria-checked=true', tag: 'button' }), 'SELECTED');
  assert.equal(classifyNoop({ ownAria: 'aria-pressed=true', tag: 'button' }), 'SELECTED');
  assert.equal(classifyNoop({ ownAria: 'aria-expanded=true', tag: 'button' }), 'OPEN-PANEL');
  assert.equal(classifyNoop({ tag: 'input' }), 'NOT-A-CONTROL');
  assert.equal(classifyNoop({ tag: 'div', ownText: 'No run open' }), 'NOT-A-CONTROL');
  assert.equal(classifyNoop({ tag: 'input', disabled: true }), 'DISABLED');
});
test('an unreviewed no-op button stays a defect', () => {
  assert.equal(classifyNoop({ ownAria: 'aria-checked=false', tag: 'button', ownText: 'Save' }), 'DEFECT');
  assert.equal(classifyNoop({ tag: 'button', ownText: 'Nothing happens' }), 'DEFECT');
});
