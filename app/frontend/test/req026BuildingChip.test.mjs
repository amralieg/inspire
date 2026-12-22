import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('REQ-026 the run card building chip shows when MVPs are building even if none are counted started', () => {
  const src = readFileSync(new URL('../src/pages/ChoosePage.jsx', import.meta.url), 'utf8');
  const line = src.split('\n').find((l) => l.includes('const buildFilter ='));
  assert.ok(line);
  assert.match(line, /\(mvpsStarted \|\| buildingCount\)/);
});
