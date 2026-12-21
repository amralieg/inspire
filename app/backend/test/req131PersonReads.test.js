// REQ-131: jobs keep the App service principal and its grant flow; every interactive App read (browse, Load groups, counts, previews,
// grouping profile) uses the person's token, so a person reads what their own grants allow and a grant ask names that person.
const test = require('node:test');
const assert = require('node:assert/strict');
const RP = require('../lib/routePolicy');
const W = require('./support/sec02World');

const { S } = W;
test.after(() => S.stopServer());

const INTERACTIVE_READS = [
  'GET /api/catalogs', 'GET /api/catalogs/:catalog/schemas', 'GET /api/tables/:catalog/:schema', // browse
  'GET /api/inspire/implement/principals', // Load groups
  'POST /api/inspire/implement/group-counts', 'GET /api/inspire/scope/counts', // counts
  'POST /api/inspire/scope/classify', 'GET /api/inspire/implement/columns', 'GET /api/inspire/implement/values', // previews
  'POST /api/money/value-preview', 'POST /api/money/rate-sample',
  'POST /api/grouping/profile', // grouping profile
];
const JOBS = ['POST /api/inspire/implement/submit', 'POST /api/inspire/implement/rerun'];

test('REQ-131: every interactive App read is declared person identity in the route policy', () => {
  const wrong = INTERACTIVE_READS.filter((key) => !RP.ROUTE_POLICY[key] || RP.identityFor(key) !== 'person');
  assert.deepEqual(wrong, []);
});

test('REQ-131: the jobs keep the App service principal (the grant flow), they are not moved to the person', () => {
  const wrong = JOBS.filter((key) => !RP.ROUTE_POLICY[key] || RP.identityFor(key) !== 'app');
  assert.deepEqual(wrong, []);
});

test('REQ-131: browse, Load groups and counts reach the workspace with the person token, never the App token', async () => {
  await W.seed({});
  const before = S.state.calls.length;
  const paths = ['/api/catalogs', '/api/catalogs/main/schemas', '/api/tables/main/s', '/api/inspire/implement/principals?q=an&type=group'];
  for (const path of paths) {
    const got = await S.request('GET', path, { person: W.COLLEAGUE });
    assert.ok(got.status < 500, `${path}: ${got.status} ${got.text.slice(0, 200)}`);
  }
  // The picker also asks Unity Catalog what the App's own service principal holds (effective-permissions of that principal, REQ-420): the App
  // checking its own grants for the Permission Required dialog, not a read of the person's data, so it is the one App call allowed.
  const calls = W.dataCalls(S.state.calls.slice(before)).filter((c) => !/\/effective-permissions\//.test(c.path));
  assert.ok(calls.length > 0, 'the reads reached the workspace');
  assert.deepEqual(W.asApp(calls).map((c) => `${c.method} ${c.path}`), [], W.describe(calls));
});
