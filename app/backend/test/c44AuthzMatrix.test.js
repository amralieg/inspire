const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');
const { ROUTE_POLICY } = require('../lib/routePolicy');
const { SAMPLES, BOSS, ME, WH, DB, qs } = require('./support/routeSamples');

// REQ-806 item 2 (NA-3, NA-4, NA-5, NA-6 offline parts, SE-3): every sampled route x every identity, with the expected status
// derived from the policy table (rule + identity), not from what the server happens to answer.
test.after(() => S.stopServer());

const OWNER = 'owner@example.com';
const label = (s) => `${s.key}${s.name ? ` (${s.name})` : ''}`;
const ownedBuild = [{ session_id: '1001', use_case_id: 'N01-U01', spec_version: 1, status: 'ready', created_by: OWNER }];

// The five callers. "sp" is the App's own service principal arriving with no user token; "forgedManager" names a manager in the
// forwarded email but carries no user token, so the manager check cannot be answered for it.
const IDENTITIES = {
  sp: { person: S.APP_SP, userToken: false },
  owner: { person: OWNER },
  manager: { person: BOSS },
  plain: { person: ME },
  anonymous: { person: '', signedIn: false },
  forgedManager: { person: BOSS, userToken: false },
};
const NO_TOKEN = ['sp', 'anonymous', 'forgedManager'];

const world = (s) => ({ managers: [BOSS], history: s.name === 'first build' ? [] : ownedBuild,
  launchers: { 77: OWNER }, sessionLaunchers: { 1001: OWNER } });
const policyRefused = (got, rule) => got.status === 403 && Boolean(got.data && got.data.policy) && (!rule || got.data.policy.rule === rule);
const dataCalls = () => S.state.calls.filter((c) => !['auth', 'policy'].includes(c.category));

// Who passes a rule's gate: managers rule = managers only; launcher/owners = the person who made it, or a manager.
const mayPass = (rule, who) => {
  if (rule === 'managers') return who === 'manager';
  if (rule === 'launcher' || rule === 'owners') return who === 'owner' || who === 'manager';
  return true;
};

for (const s of SAMPLES) {
  const entry = ROUTE_POLICY[s.key];
  const rule = s.rule;
  const gated = !['any', 'delegated'].includes(rule);
  for (const [who, id] of Object.entries(IDENTITIES)) {
    test(`SE-3 ${label(s)} as ${who}`, async () => {
      S.reset(world(s));
      const got = await S.request(s.method, s.path, { ...id, body: s.body });
      const note = `${label(s)} as ${who} answered ${got.status}: ${got.text.slice(0, 200)}`;
      assert.doesNotMatch(got.text, /\n\s+at |node_modules/, 'no stack trace');
      if (gated) {
        if (mayPass(rule, who)) assert.equal(policyRefused(got), false, note);
        else {
          assert.ok(policyRefused(got, rule), note); // NA-4/NA-5: refused by the rule, 403
          assert.deepEqual(S.state.calls.filter((c) => c.category === 'action'), [], 'a refused caller changes nothing');
        }
        return;
      }
      if (NO_TOKEN.includes(who) && entry.identity === 'person') {
        assert.equal(got.status, 401, note); // reads or acts with the person's own token, so no token is 401
        assert.deepEqual(dataCalls(), [], 'no Databricks call is made for a caller with no sign-in');
        return;
      }
      if (!NO_TOKEN.includes(who)) assert.equal(policyRefused(got), false, note); // NA-3 inverse: a signed-in person is let in by 'any'
    });
  }
}

// SE-3 "never data": a caller with no identity gets no 2xx answer from any route the policy gates or ties to a person. The
// 'any' routes that answer anonymous with 2xx hold no Databricks data: each is named here with what it returns.
const ANON_OK = {
  'POST /api/output-folder/check': 'echoes the folder path the caller sent, after the path rules; no Databricks read',
  'POST /api/inspire/runplans/tick': 'advances the queue and answers {ok:true}; plans are matched to their owner, so it exposes none',
};
test('SE-3: an anonymous caller gets no 2xx answer from a gated or person route; any other 2xx is on the named no-data list', async () => {
  const twoXx = [];
  for (const s of SAMPLES) {
    const entry = ROUTE_POLICY[s.key];
    S.reset(world(s));
    const got = await S.request(s.method, s.path, { ...IDENTITIES.anonymous, body: s.body });
    if (got.status >= 200 && got.status < 300) twoXx.push(s.key);
  }
  const unexplained = [...new Set(twoXx)].filter((k) => !Object.hasOwn(ANON_OK, k)
    && (!['any', 'delegated'].includes(ROUTE_POLICY[k].rule) || ROUTE_POLICY[k].identity === 'person'));
  assert.deepEqual(unexplained, []);
  assert.deepEqual([...new Set(twoXx)].sort(), Object.keys(ANON_OK).sort(), 'the named no-data list is exact');
  assert.ok(twoXx.length > 0 || Object.keys(ANON_OK).length === 0);
});

// One query string that satisfies every route's required parameters, so the answer comes from the sign-in check, not validation.
const GET_QUERY = qs({ path: '/Workspace/Users/someone@example.com', table: 'main.sales.orders', column: 'region', warehouse_id: WH, inspire_database: DB,
  session_id: '1001', use_case_id: 'N01-U01', q: 'a', catalog: 'main', schema: 'sales', name: 'x' });
test('SE-3: every GET route that reads with the person\'s own token answers 401 with no identity and no token, and makes no data call', async () => {
  const keys = Object.keys(ROUTE_POLICY).filter((k) => k.startsWith('GET /') && ROUTE_POLICY[k].identity === 'person'
    && ROUTE_POLICY[k].rule === 'any' && !/[:*{$]/.test(k));
  assert.ok(keys.length >= 5, `found ${keys.length} plain person GET routes`);
  for (const key of keys) {
    for (const who of NO_TOKEN) {
      S.reset({ managers: [BOSS] });
      const got = await S.request('GET', `${key.slice(4)}?${GET_QUERY}`, { ...IDENTITIES[who] });
      assert.equal(got.status, 401, `${key} as ${who}: ${got.status} ${got.text.slice(0, 160)}`);
      assert.deepEqual(dataCalls(), [], `${key} as ${who} made a data call`);
    }
  }
});

test('NA-6: a person who is not an owner or manager cannot grant; the refusal is a plain 403 naming the rule and no GRANT runs', async () => {
  const s = SAMPLES.find((x) => x.key === 'POST /api/inspire/implement/grant-access');
  S.reset(world(s));
  const got = await S.request(s.method, s.path, { ...IDENTITIES.plain, body: s.body });
  assert.ok(policyRefused(got, 'owners'), got.text.slice(0, 300));
  assert.match(got.data.error, /Ask an owner or an App manager/);
  assert.ok(Array.isArray(got.data.permissions) && got.data.permissions.length > 0, 'the refusal carries the Permission Required entry the page shows');
  assert.ok(S.state.calls.every((c) => !/^\s*GRANT /i.test(c.statement || '')), 'no GRANT statement ran');
});

test('NA-3: with no identity at all, no registered changing route lets a caller past its gate', async () => {
  for (const s of SAMPLES.filter((x) => !['any', 'delegated'].includes(x.rule))) {
    S.reset(world(s));
    const got = await S.request(s.method, s.path, { ...IDENTITIES.anonymous, body: s.body });
    assert.ok(policyRefused(got), label(s));
  }
});
