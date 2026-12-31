import test from 'node:test'; import assert from 'node:assert/strict';
import { dryRunSuite } from './dryRun.mjs'; import { spec, pickConfidence } from '../walk495.mjs'; import { expectOn } from './dryRun.mjs';
const steps = (n) => ['low', 'medium', 'high'].map((l, i) => `<i data-confidence-step="${l}" ${i < n ? 'data-on' : ''} style="display:inline-block;width:20px;height:10px"></i>`).join('');
const meter = (level, n, text = `${level} confidence`) => `<div role="dialog"><div data-wizard-footer></div><span data-confidence-visual data-confidence-level="${level}">${steps(n)}<b>${text}</b></span></div>`;
dryRunSuite(test, assert, spec, meter('medium', 2), [
  ['the meter is missing', '<div role="dialog"><p>review</p></div>'], ['lit steps do not match the level', meter('high', 1)],
  ['the level is unknown', meter('great', 2, 'great confidence')], ['the text does not name the level', meter('medium', 2, 'fine')], ['the dialog is not open', '<p>x</p>'],
], { session: '1', uc: 'x' });
// The walk must choose a confidence (the meter shows the chosen one): the step that asks it gets Medium ticked, once.
const ask = (checked) => `<div role="dialog"><div role="radiogroup" aria-label="How confident are you in this value?">${['Low', 'Medium', 'High'].map((l) => `<label><input type="radio" name="c" ${checked === l ? 'checked' : ''}>${l}</label>`).join('')}</div></div>`;
const pick = (html) => expectOn({ expect: async (page) => { const d = page.locator('[role=dialog]'); const did = await pickConfidence(d); return [did, await d.getByRole('radio', { name: 'Medium', checked: true }).count()]; } }, html);
test('REQ-495: pickConfidence ticks Medium when none is chosen', async () => { assert.deepEqual(await pick(ask(null)), [true, 1]); });
test('REQ-495: pickConfidence keeps a confidence already chosen', async () => { assert.deepEqual(await pick(ask('High')), [false, 0]); });
test('REQ-495: pickConfidence does nothing on a step with no confidence question', async () => { assert.deepEqual(await pick('<div role="dialog"><p>x</p></div>'), [false, 0]); });
