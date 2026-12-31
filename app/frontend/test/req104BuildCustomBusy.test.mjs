import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('REQ-104 Build custom is off while the same row is building', () => {
  const src = readFileSync(new URL('../src/components/BuildNext.jsx', import.meta.url), 'utf8');
  const line = src.split('\n').find((l) => l.includes('data-build-custom={row.id}'));
  assert.ok(line);
  assert.match(line, /disabled=\{build\.busy\}/);
});
