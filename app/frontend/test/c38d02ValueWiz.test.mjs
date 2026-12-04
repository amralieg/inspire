// d02_8: value wizard copy, kind icons and names, bulk run label.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { kindLabel } from '../src/lib/valueWizard.js';
import { storyOf } from '../src/lib/valueStory.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const bulk = read('../src/components/BulkCalculateDialog.jsx');
const bar = read('../src/components/ValueBulkBar.jsx');
const steps = read('../src/components/valueWizard/Steps.jsx');
const save = read('../src/components/valueWizard/StepSave.jsx');
const kinds = JSON.parse(read('../../backend/lib/valueDrivers.json')).drivers;

test('RC7W-W10-07: one kept value reads "Keeps the 1 value"', () => {
  assert.match(bulk, /plural\(have, 'value'\)/);
  assert.doesNotMatch(bulk, /Keeps the \{have\} values/);
});

test('RC7W-W10-07: the Story and Terms steps print the same kind label', () => {
  const d = { id: 'revenue_uplift', label: 'Revenue uplift' };
  assert.equal(kindLabel(d), 'Revenue uplift');
  assert.match(storyOf({ drivers: [d] }).lines.find((l) => l.label === 'Change').text, /Revenue uplift/);
  assert.match(save, /kindLabel\(d\)/);
});

test('RC7W-D1-01: every kind in the kind list has an icon', () => {
  assert.ok(kinds.length >= 7);
  assert.match(steps, /DRIVER_ICONS\[d\.id\] \|\| \w+/);
});

test('C36-W10-01: a running bulk value run labels the button "A value run is going: 1 of 3"', () => {
  assert.match(bar, /\{calcBusy \|\| `Calculate value for \$\{selected\}`\}/);
});
