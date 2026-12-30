const test = require('node:test');
const assert = require('node:assert/strict');
const { ROUTE_POLICY } = require('../lib/routePolicy');

const DISCOVER = ['POST /api/run', 'GET /api/run/launch/:launchId', 'GET /api/run/:runId', 'POST /api/inspire/runplans/launch', 'POST /api/inspire/runplans/start', 'POST /api/inspire/runplans/tick'];
const BUILDS = ['POST /api/inspire/implement/plan', 'POST /api/inspire/implement/preflight', 'POST /api/inspire/implement/submit', 'POST /api/inspire/implement/rerun',
  'POST /api/inspire/implement/control', 'POST /api/inspire/implement/uninstall-one', 'POST /api/inspire/implement/settings/run'];
const LISTS = ['GET /api/inspire/sessions', 'GET /api/inspire/usecases', 'GET /api/inspire/runplans', 'GET /api/inspire/implement/history', 'GET /api/inspire/implement/runs',
  'GET /api/inspire/implement/status', 'GET /api/inspire/implement/tables', 'GET /api/inspire/implement/usecase-assets', 'GET /api/inspire/implement/alerts'];

for (const [what, routes] of [['Discover', DISCOVER], ['builds', BUILDS], ['lists', LISTS]]) {
  test(`D-SL-10B: Inspire's own ${what} routes run as the App service principal, never as the person`, () => {
    for (const key of routes) {
      assert.ok(ROUTE_POLICY[key], `${key} has a route policy`);
      assert.equal(ROUTE_POLICY[key].identity, 'app', `${key} runs as the App`);
    }
  });
}

test('D-SL-10B: a build or list route never needs the person token scopes', () => {
  for (const key of [...BUILDS, ...LISTS, ...DISCOVER]) assert.equal(ROUTE_POLICY[key].scopes, undefined, `${key} asks for no person scopes`);
});
