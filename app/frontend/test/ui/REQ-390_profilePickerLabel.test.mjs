import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pickerLabel, restoredProfile } from '../../src/lib/profilePicker.js';

test('REQ-390: a restored profile keeps its name in the picker, changed or not', () => {
  const p = { profile_id: 'p1', name: 'Retail', spec: {} };
  assert.equal(restoredProfile(p), p);
  assert.equal(restoredProfile({ profile_id: 'p1' }), null);
  assert.equal(restoredProfile(null), null);
  assert.equal(pickerLabel('Retail', true, true), 'Retail');
  assert.equal(pickerLabel('Retail', true, false), 'Retail (changed)');
  assert.equal(pickerLabel('Other', false, false), 'Other');
  const page = readFileSync(new URL('../../src/pages/LaunchPage.jsx', import.meta.url), 'utf8');
  assert.equal((page.match(/pickerLabel\(/g) || []).length, 2);
});
