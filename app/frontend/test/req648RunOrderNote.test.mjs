import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { RUN_ORDER_NOTE } from '../src/lib/runOrderNote.js';

test('REQ-648: Review & start tells the person the selected runs go one at a time, best fit first', () => {
  assert.match(RUN_ORDER_NOTE, /one at a time/);
  const step = readFileSync(new URL('../src/components/startWizard/RunsPlanStep.jsx', import.meta.url), 'utf8');
  assert.match(step, /\{RUN_ORDER_NOTE\}<\/p>/);
});
