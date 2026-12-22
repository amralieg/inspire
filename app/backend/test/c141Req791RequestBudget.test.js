'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { requestBudget } = require('../lib/relationships');

test('REQ-791: a Links read never waits past the proxy limit, whatever budget the client asks for', () => {
  assert.equal(requestBudget(300000), 45000);
  assert.equal(requestBudget(1000), 1000);
  assert.equal(requestBudget(undefined), 45000);
  assert.equal(requestBudget(-5), 45000);
});
