const test = require('node:test');
const assert = require('node:assert/strict');
const { matchLaunchParams } = require('../lib/matchRoutes');

test('REQ-1478: a match launch with no business name from the session or the page throws a 400 and builds no params', () => {
  for (const params of [undefined, {}, { '00_business_name': '  ' }]) {
    assert.throws(() => matchLaunchParams(params, 'c.s', 7, 'accept', ''), (e) => e.statusCode === 400 && /business name/i.test(e.message));
  }
});

test('REQ-1478 must-keep: the session name or a typed name builds the params, and the session name does not erase a typed one', () => {
  assert.equal(matchLaunchParams({}, 'c.s', 7, 'accept', 'Session Co')['00_business_name'], 'Session Co');
  assert.equal(matchLaunchParams({ '00_business_name': 'Typed Co' }, 'c.s', 7, 'accept', '')['00_business_name'], 'Typed Co');
});
