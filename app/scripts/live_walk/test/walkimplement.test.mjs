import test from 'node:test'; import assert from 'node:assert/strict';
import { nextAction, OUTPUTS } from '../walkimplement.mjs';
test('build wins over next, next alone is next, neither is null', () => {
  assert.equal(nextAction(['Back', 'Next', 'Build with these choices']), 'build');
  assert.equal(nextAction(['Back', 'Next']), 'next');
  assert.equal(nextAction(['Back', 'All Good, Build it Now']), 'build');
  assert.equal(nextAction(['Back', 'Cancel']), null);
  assert.equal(nextAction([]), null);
});
test('all four deliverables are ticked', () => assert.deepEqual(OUTPUTS, ['dashboard', 'genie_space', 'app', 'alert']));
