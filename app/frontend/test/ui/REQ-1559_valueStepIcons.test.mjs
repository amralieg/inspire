import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { VALUE_STEPS, VALUE_STEP_ICON_NAMES } from '../../src/lib/valueSteps.js';

const dialog = readFileSync(new URL('../../src/components/CalculateValueDialog.jsx', import.meta.url), 'utf8');

test('REQ-1559 every value page step has its own icon, imported and rendered in the rail', () => {
  assert.equal(VALUE_STEPS.length, VALUE_STEP_ICON_NAMES.length);
  assert.equal(new Set(VALUE_STEP_ICON_NAMES).size, VALUE_STEPS.length);
  const lucide = dialog.match(/import \{([^}]*)\} from 'lucide-react'/)[1];
  for (const name of VALUE_STEP_ICON_NAMES) assert.match(lucide, new RegExp(`\\b${name}\\b`));
  assert.match(dialog, /STEP_ICONS\[/);
});

test('REQ-1559 a hidden step does not shift the icons: each rail row takes its icon by its place in VALUE_STEPS', () => {
  assert.match(dialog, /<StepIcon index=\{STEPS\.indexOf\(name\)\} \/>/);
  assert.doesNotMatch(dialog, /<StepIcon index=\{k\} \/>/);
});
