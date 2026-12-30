import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VALUE_STEPS } from '../src/lib/valueSteps.js';

const SRC = readFileSync(new URL('../src/components/CalculateValueDialog.jsx', import.meta.url), 'utf8');

test('REQ-1622: the value dialog takes its steps from valueSteps.js and keeps no second list', () => {
  assert.match(SRC, /import \{[^}]*\bVALUE_STEPS\b[^}]*\} from '\.\.\/lib\/valueSteps\.js'/);
  for (const name of VALUE_STEPS) assert.equal(SRC.split(`'${name}'`).length - 1, 0, `${name} is spelled out in the dialog`);
});
