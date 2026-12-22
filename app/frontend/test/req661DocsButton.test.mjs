import test from 'node:test';
import assert from 'node:assert/strict';
import { docsButtonClass, BTN_PRIMARY, BTN_OUTLINE } from '../src/lib/rowButtons.js';

test('REQ-661: the docs button takes the same filled style as Build MVP, not the outline', () => {
  assert.equal(docsButtonClass(), BTN_PRIMARY);
  assert.notEqual(docsButtonClass(), BTN_OUTLINE);
  assert.match(docsButtonClass(), /bg-primary-solid text-white/);
});
