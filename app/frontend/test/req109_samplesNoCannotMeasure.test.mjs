import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('REQ-109: the Start wizard Data step has no sample cannot-measure notice or CREATE TABLE copy text', () => {
  const src = readFileSync(new URL('../src/components/startWizard/StartWizard.jsx', import.meta.url), 'utf8');
  const line = src.split('\n').find((l) => l.includes('const dataChecks'));
  assert.ok(line);
  assert.doesNotMatch(src, /cannot be measured|CREATE TABLE|inSamples/);
});
