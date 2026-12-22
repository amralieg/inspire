import test from 'node:test';
import assert from 'node:assert/strict';
import { noModelNotice } from '../src/lib/valueWizard.js';

test('REQ-1541: the no-model notice is at most 20 words and keeps the reason', () => {
  const text = noModelNotice('No chat model is ready');
  assert.ok(text.split(/\s+/).length <= 20, text);
  assert.match(text, /^No AI model planned this value \(No chat model is ready\)/);
});
