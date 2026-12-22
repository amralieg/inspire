import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('REQ-792: the optional profile on step 1 shows no danger styling or alert, even when it fails to load', () => {
  const s = readFileSync(new URL('../src/pages/LaunchPage.jsx', import.meta.url), 'utf8');
  const line = s.split('\n').find((l) => l.includes('data-launch-profile-error'));
  assert.ok(line);
  assert.doesNotMatch(line, /text-error|text-danger|role="alert"/);
});
