import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as m from '../src/lib/focusSpec.js';

test('REQ-540 focusSpec', () => {
  const { resolveFocusSpec, validFocusSpec, variedFocusSpec } = m;
  const d = { prompt: 'd', options: ['a', 'b'] };
  assert.equal(resolveFocusSpec(null, d), d);
  assert.equal(resolveFocusSpec({ prompt: 'p', options: ['a', 'a'] }, d), d);
  const ok = { prompt: 'p', options: ['a', 'b'] };
  assert.equal(resolveFocusSpec(ok, d), ok);
});
