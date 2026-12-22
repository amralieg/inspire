import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('REQ-171 two filters on one column each render their own list row', () => {
  const src = readFileSync(new URL('../src/components/UseCaseDetailBody.jsx', import.meta.url), 'utf8');
  const line = src.split('\n').find((l) => l.includes('<li key=') && l.includes('f.column'));
  assert.ok(line);
  assert.ok(!/key=\{f\.column\}/.test(line), 'key must not be the bare column');
});
