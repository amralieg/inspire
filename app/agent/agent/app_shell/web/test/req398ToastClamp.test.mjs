import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('REQ-398: the toast text is held to two lines so Undo and Apply to N similar stay in view', () => {
  const css = readFileSync(new URL('../src/styles/work.css', import.meta.url), 'utf8');
  const rule = css.split('\n').find((l) => l.startsWith('.toast-t{')) || '';
  assert.match(rule, /-webkit-line-clamp:2/);
  assert.match(rule, /overflow:hidden/);
});
