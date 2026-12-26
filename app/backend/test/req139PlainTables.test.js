const test = require('node:test');
const assert = require('node:assert/strict');
const PE = require('../lib/permissionError');

test('REQ-139: a failure body never names an internal __inspire_ table', () => {
  const body = PE.failureBody({}, '[TABLE_OR_VIEW_NOT_FOUND] The table or view `main`.`inspire`.`__inspire_session` cannot be found.');
  assert.doesNotMatch(body.error, /__inspire_/);
  assert.match(body.error, /cannot be found/);
});

test('REQ-139: a message that names no internal table is unchanged', () => {
  assert.equal(PE.failureBody({}, 'The warehouse is stopped.').error, 'The warehouse is stopped.');
});
