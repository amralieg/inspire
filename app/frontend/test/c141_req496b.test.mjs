import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const save = readFileSync(new URL('../src/components/valueWizard/StepSave.jsx', import.meta.url), 'utf8');

test('REQ-496b: once saved, the history and range note sit in one collapsed block so the Save step fits 1280x800 with no scroll', () => {
  assert.match(save, /saved\s*\?\s*<details data-save-extras=""/);
  assert.doesNotMatch(save, /<details[^>]*\bopen\b/);
});

test('REQ-496b: before the save the notes stay in view, not folded', () => {
  assert.match(save, /:\s*children\}/);
});
