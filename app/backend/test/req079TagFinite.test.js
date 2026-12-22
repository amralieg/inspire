const test = require('node:test');
const assert = require('node:assert/strict');
const { valueTagParts, STAKE_TAG } = require('../lib/runValueTags');

test('REQ-079 a value tag is always a whole number of thousands, never Infinity', () => {
  assert.equal(valueTagParts({ atStake: Infinity })[STAKE_TAG], '0');
  assert.equal(valueTagParts({ atStake: 2500000 })[STAKE_TAG], '2500');
});
