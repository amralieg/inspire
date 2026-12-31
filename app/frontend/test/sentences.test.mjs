import test from 'node:test';
import assert from 'node:assert/strict';
import { joinSentences, sentenceOf } from '../src/lib/sentences.js';

// REQ-370 (unt49): two messages never run on into one sentence ("...instead Its scope was dropped"); the backend copy has its own test.
test('a part without an end mark gets a full stop, one with an end mark keeps it (must-keep)', () => {
  assert.equal(sentenceOf('Nothing was dropped'), 'Nothing was dropped.');
  assert.equal(sentenceOf('Is it whole?'), 'Is it whole?');
  assert.equal(sentenceOf('  Done!  '), 'Done!');
});

test('joined parts read as whole sentences, and empty parts vanish (must-exclude)', () => {
  assert.equal(joinSentences('The filter was removed instead', 'Its scope was dropped.'), 'The filter was removed instead. Its scope was dropped.');
  assert.equal(joinSentences('', null, undefined, 'Only one'), 'Only one.');
  assert.equal(joinSentences(), '');
});
