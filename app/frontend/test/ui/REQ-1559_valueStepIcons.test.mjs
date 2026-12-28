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

test('REQ-1559 the rail icon follows the step name, not its position among the visible steps', () => {
  assert.match(dialog, /<StepIcon index=\{STEPS\.indexOf\(name\)\} \/>/);
  assert.doesNotMatch(dialog, /<StepIcon index=\{k\} \/>/);
});

const THEME_FILES = ['CalculateValueDialog.jsx', 'ValueBigNumber.jsx', 'MvpValuePanel.jsx', 'ValueDrivers.jsx', 'ValueSplit.jsx', 'ValueHow.jsx', 'ValueBox.jsx', 'ValueInfo.jsx', 'ValueEditPanel.jsx'];
const HARD_COLOUR = /#[0-9a-fA-F]{3,8}\b|\b(?:rgb|hsl)a?\(|\b(?:bg|text|border|ring|fill|stroke)-(?:white|black|gray|slate|zinc|neutral|stone|red|green|blue|amber|yellow|orange|purple|indigo|emerald|sky)(?:-\d+)?\b/;

test('REQ-1559 the value page follows the app theme: only theme tokens, no hard-coded colour', () => {
  for (const f of THEME_FILES) {
    const src = readFileSync(new URL(`../../src/components/${f}`, import.meta.url), 'utf8');
    assert.doesNotMatch(src, HARD_COLOUR, `${f} hard-codes a colour instead of a theme token`);
  }
  assert.match(dialog, /bg-primary-solid/);
  assert.match(dialog, /text-primary-fg/);
  assert.match(dialog, /border-border/);
});

test('REQ-1559 the hard-colour guard fires on a planted literal', () => {
  assert.match('<div className="bg-white text-gray-900" />', HARD_COLOUR);
  assert.match('style={{ color: "#fff" }}', HARD_COLOUR);
  assert.doesNotMatch('<div className="bg-primary-solid text-text-primary" />', HARD_COLOUR);
});
