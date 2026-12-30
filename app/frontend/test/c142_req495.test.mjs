import test from 'node:test';
import assert from 'node:assert/strict';
import { confidenceLevelOf, bodyOf, initialAnswers } from '../src/lib/valueWizard.js';

test('a chosen confidence in any case or spacing is read as its level', () => {
  assert.equal(confidenceLevelOf(' High '), 'high');
  assert.equal(confidenceLevelOf('Medium'), 'medium');
  assert.equal(confidenceLevelOf('low'), 'low');
});

test('an unknown or missing confidence is no level', () => {
  assert.equal(confidenceLevelOf('certain'), '');
  assert.equal(confidenceLevelOf(undefined), '');
});
