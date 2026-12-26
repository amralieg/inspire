import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const saving = readFileSync(new URL('../src/saving.jsx', import.meta.url), 'utf8');

test('REQ-054: a disabled Save button with no named reason still says something is missing', () => {
  assert.match(saving, /export const NOT_READY = '[^']+';/);
  assert.match(saving, /disabled && !gate\.busy \? why \|\| NOT_READY : ''/);
  assert.match(saving, /\{reason && <small className="save-why" data-save-missing>\{reason\}<\/small>\}/);
});
