const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('../lib/showcase');

const ok = { status: 200, body: {} };
const bundle = (build) => ({
  inspire: {
    'GET /api/inspire/value/totals': ok, 'GET /api/inspire/value/yearly': ok, 'GET /api/inspire/value/estimates': ok,
    'GET /api/workspace/list?path=/a': ok, 'GET /api/workspace/export?path=/a/b.pdf': ok,
  },
  mvps: { m: { api: { 'GET /api/app': ok, 'GET /api/x': ok } } },
  build,
});

test('REQ-560: a demo recorded by an older build than the running one is stale', () => {
  assert.deepEqual(S.showcaseStale(bundle('v1.6.1'), 'v1.7.0'), ['recorded by an older build']);
});

test('REQ-560: a demo recorded by the running build is fresh', () => {
  assert.deepEqual(S.showcaseStale(bundle('v1.7.0'), 'v1.7.0'), []);
  assert.deepEqual(S.showcaseStale(bundle('v1.6.1')), []);
});
