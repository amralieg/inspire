// REQ-594e: terms and conditions: a tick box below the text; ticking it approves and enables the next step (Accept and save).
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8');
const save = read('../src/components/valueWizard/StepSave.jsx');
const dialog = read('../src/components/CalculateValueDialog.jsx');
const disclaimer = read('../src/components/ValueDisclaimer.jsx');

test('REQ-594e: the terms text comes first and the accept tick box sits below it, driven by the accepted state', () => {
  assert.match(disclaimer, /data-value-disclaimer/);
  const text = save.indexOf('<ValueDisclaimer');
  const tick = save.indexOf('data-value-accept');
  assert.ok(text > 0 && tick > text, 'the tick box is below the terms text');
  assert.match(save, /<input type="checkbox" data-value-accept="" checked=\{saved \|\| accepted\}[^>]*onChange=\{\(e\) => onAccepted\(e\.target\.checked\)\}/);
});

test('REQ-594e: the next step (Accept and save) is disabled until the box is ticked, and the tick starts off and clears when the page changes', () => {
  assert.match(dialog, /const \[accepted, setAccepted\] = useState\(false\)/);
  assert.match(dialog, /if \(page !== 'terms'\) setAccepted\(false\)/);
  assert.match(dialog, /disabled=\{!accepted \|\| busy\} onClick=\{acceptAndSave\}[^>]*>\{busy \? 'Saving\.\.\.' : 'Accept and save'\}/);
  assert.match(dialog, /accepted=\{accepted\} onAccepted=\{setAccepted\}/);
});
