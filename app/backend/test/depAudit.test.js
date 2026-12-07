// REQ-806: backend runtime dependencies stay above the last version with a high/critical npm advisory.
const test = require('node:test');
const assert = require('node:assert/strict');
const lock = require('../package-lock.json');

// First version without a known high/critical advisory (npm audit --omit=dev, 2026-12).
const FLOORS = { 'adm-zip': '0.6.1', 'body-parser': '2.4.0', 'js-yaml': '4.3.2', multer: '2.5.0', 'proxy-addr': '2.0.8', qs: '6.17.0' };
const parts = (v) => v.split('-')[0].split('.').map(Number);
const atLeast = (have, floor) => {
  const [a, b] = [parts(have), parts(floor)];
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return true;
};

test('locked runtime dependencies are at or above the advisory floor', () => {
  for (const [name, floor] of Object.entries(FLOORS)) {
    const have = lock.packages[`node_modules/${name}`]?.version;
    assert.ok(have && atLeast(have, floor), `${name} ${have} is below ${floor}`);
  }
});

test('the floor check rejects a vulnerable version and keeps a safe one', () => {
  assert.equal(atLeast('0.5.17', '0.6.1'), false);
  assert.equal(atLeast('2.4.0', '2.4.0'), true);
  assert.equal(atLeast('2.10.0', '2.4.0'), true);
});
