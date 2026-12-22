const test = require('node:test');
const assert = require('node:assert/strict');
const { blockedPageText } = require('../../frontend/src/lib/accessRequestText.js');

test('REQ-797: a blocked new tab tells the person the exact steps', () => {
  const t = blockedPageText('main.s');
  assert.match(t, /blocked/);
  assert.match(t, /main\.s/);
  assert.match(t, /click Request permission/);
  assert.match(t, /click Try again/);
});
