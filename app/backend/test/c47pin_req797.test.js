// REQ-797 (pin): when the page has to be opened, the person is told exactly what to do there (4 numbered steps naming the object,
// the Permissions tab, Request permission, SELECT, and coming back to Try again).
const test = require('node:test');
const assert = require('node:assert/strict');
const { requestStepLines } = require('../../frontend/src/lib/accessRequestText.js');

test('REQ-797: the steps are four, name the object, and cover open, Request permission, pick a privilege, come back', () => {
  const steps = requestStepLines('main.s.orders');
  assert.equal(steps.length, 4);
  assert.match(steps[0], /Open the Permissions page.*main\.s\.orders.*Permissions tab/);
  assert.match(steps[1], /click Request permission/);
  assert.match(steps[2], /SELECT/);
  assert.match(steps[3], /Try again/);
});
