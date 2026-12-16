import test from 'node:test'; import assert from 'node:assert/strict';
import { nextAction, enabledNames, tickPlan, START, OUTPUTS } from '../walkimplement.mjs';
test('build wins over next, next alone is next, neither is null', () => {
  assert.equal(nextAction(['Back', 'Next', 'Build with these choices']), 'build');
  assert.equal(nextAction(['Back', 'Next']), 'next');
  assert.equal(nextAction(['Back', 'All Good, Build it Now']), 'build');
  assert.equal(nextAction(['Back', 'Cancel']), null);
  assert.equal(nextAction([]), null);
});
test('all four deliverables are ticked', () => assert.deepEqual(OUTPUTS, ['dashboard', 'genie_space', 'app', 'alert']));
test('a disabled final button is not an action until the access check ends', () => {
  const during = [{ name: 'Back' }, { name: 'All Good, Build it Now', disabled: true }, { name: 'Close', ariaDisabled: 'true' }];
  assert.deepEqual(enabledNames(during), ['Back']);
  assert.equal(nextAction(enabledNames(during)), null);
  assert.equal(nextAction(enabledNames([{ name: 'Back' }, { name: 'All Good, Build it Now', disabled: false }])), 'build');
});
test('the output checkbox is the card button: unchecked enabled cards of the four are clicked, the rest are not', () => {
  const cards = [{ id: 'dashboard', checked: 'false', disabled: false }, { id: 'genie_space', checked: 'false', disabled: false }, { id: 'app', checked: 'true', disabled: false }, { id: 'alert', checked: 'false', disabled: true }, { id: 'notebook', checked: 'false', disabled: false }];
  assert.deepEqual(tickPlan(cards), ['dashboard', 'genie_space']);
});
test('the wizard opens from the first-build or the rebuild button', () => { assert.ok(START.test('Start Use Case MVP')); assert.ok(START.test('Change choices and build again')); assert.ok(!START.test('Uninstall this use case')); });
