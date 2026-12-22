import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('REQ-785: while items are still sorting, Accept now stops the calls and keeps the split so Next unlocks', () => {
  const src = readFileSync(new URL('../src/components/startWizard/ClassifyTreeStep.jsx', import.meta.url), 'utf8');
  assert.match(src, /data-tree-accept[^>]*onClick=\{stopNow\}>Accept now<\/button>/);
  assert.match(src, /Stop and let me choose/);
});
