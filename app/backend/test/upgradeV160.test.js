// REQ-UPG-01 (UPG-01/02/03): a v1.6.0 workspace keeps its work after the upgrade. Fixtures have the v1.6.0 shapes: a __inspire_session row with
// no __inspire_launch row (a notebook-started run, launcher unknown), an empty scope, use cases saved as Nx-Ux, an MVP row saved by v1.6.0.
const test = require('node:test');
const assert = require('node:assert/strict');
const W = require('./support/sec02World');
const I = require('../lib/inspireImplement');
const { makeApp, listen } = require('./support/implementApp');

const { S } = W;
const realFetch = global.fetch; // W.seed wraps global.fetch for the App server; the implement harness needs the plain one
test.after(() => S.stopServer());

const NOTEBOOK_EMPTY = '6101'; // started from the notebook: no ledger row, no scope
const NOTEBOOK_SCOPED = '6102'; // started from the notebook: no ledger row, a scope
const MANAGER = 'manager@example.com';
const ONE = (sid) => `/api/inspire/session?${W.DB}&session_id=${sid}`;
const LIST = `/api/inspire/sessions?${W.DB}&all=1`;
const listed = (got) => ((got.data && got.data.sessions) || []).map((s) => String(s.session_id));

async function seedV160() {
  await W.seed();
  W.world.extraScope = { [NOTEBOOK_EMPTY]: { business_name: 'NotebookCo', tables_str: '' }, [NOTEBOOK_SCOPED]: { business_name: 'ScopedCo', tables_str: W.TABLE } };
  S.state.managers = [MANAGER];
  S.state.knownSessions = [...S.state.knownSessions, NOTEBOOK_EMPTY, NOTEBOOK_SCOPED];
  S.state.sessionList = [...S.state.sessionList,
    { session_id: NOTEBOOK_EMPTY, business_name: 'NotebookCo', completed_percent: 100, create_at: '2026-11-18T10:00:00Z', business_runs: 1, business_rank: 1 },
    { session_id: NOTEBOOK_SCOPED, business_name: 'ScopedCo', completed_percent: 100, create_at: '2026-11-17T10:00:00Z', business_runs: 1, business_rank: 1 }];
}

test('UPG-01: an App manager lists and opens a v1.6.0 session with no launch-ledger row or an empty scope', async () => {
  await seedV160();
  const list = await S.request('GET', LIST, { person: MANAGER });
  for (const sid of [NOTEBOOK_EMPTY, NOTEBOOK_SCOPED]) {
    assert.ok(listed(list).includes(sid), `manager list lacks ${sid}: ${JSON.stringify(listed(list))}`);
    const got = await S.request('GET', ONE(sid), { person: MANAGER });
    assert.equal(got.status, 200, `manager opening ${sid}: ${got.status} ${got.text.slice(0, 200)}`);
  }
});

test('UPG-01: a person who is not a manager still does not see them (fail closed)', async () => {
  await seedV160();
  const list = await S.request('GET', LIST, { person: W.COLLEAGUE });
  assert.ok(!listed(list).includes(NOTEBOOK_EMPTY), `empty scope shown to a non-manager: ${JSON.stringify(listed(list))}`);
  const got = await S.request('GET', ONE(NOTEBOOK_EMPTY), { person: W.COLLEAGUE });
  assert.equal(got.status, 403, got.text.slice(0, 200));
});

test('UPG-01: a manager still cannot see a session another person launched when its scope is unreadable to them', async () => {
  await seedV160();
  S.state.managers = [W.READER];
  const got = await S.request('GET', ONE(W.SECRET), { person: W.READER });
  assert.equal(got.status, 403, got.text.slice(0, 200));
});

test('UPG-02: Run again on a failed v1.6.0 Generate Use Cases run is refused, and the advice is to start a new Discover run', async () => {
  const { sanitizeInspireNotebookJobParams } = require('../lib/inspireJobParams');
  assert.throws(() => sanitizeInspireNotebookJobParams({ '15_operation': 'Generate Use Cases' }),
    (err) => /Generate Use Cases is no longer a launch operation/.test(err.message) && /Start a new Discover Use Cases run/.test(err.message), 'message');
});

// UPG-03: v1.6.0 saved the MVP row (and its use case) under Nx-Ux; a build asked with AIx-UCx must append to that row's id, not open a second one.
for (const [held, asked] of [['N01-U03', 'AI01-UC03'], ['AI01-UC03', 'N01-U03']]) {
  test(`UPG-03: submit asked with ${asked} on a session whose build is saved as ${held} writes the next version under ${held}`, async () => {
    const spec = { use_case_id: held, use_case_name: 'Predict churn', config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out' }, outputs: { dashboard: true } };
    const row = { session_id: '42', use_case_id: held, spec_version: 1, status: 'ready', created_by: 'owner@example.com', updated_at: '2026-10-21T04:00:00Z',
      spec_json: JSON.stringify(I.validateImplementSpec(I.withInspireUrl(spec, 'https://inspire.example.com')).spec) };
    const made = makeApp({ history: [row], useCase: { id: held, use_case: 'Predict churn', primary_table: 'main.s.orders', tables_involved: 'main.s.orders' },
      useCases: [{ id: held, use_case: 'Predict churn', primary_table: 'main.s.orders', tables_involved: 'main.s.orders' }], me: { applicationId: 'app-sp-2', displayName: 'inspire' }, tokenKind: 'app', forwardedToken: 'person-tok', columns: [] });
    const srv = await listen(made.app);
    try {
      const resp = await realFetch(`${srv.url}/api/inspire/implement/submit`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', rebuild_as_is: true, spec: { ...spec, use_case_id: asked } }) });
      const data = await resp.json();
      assert.equal(resp.status, 200, JSON.stringify(data));
      const insert = made.sqlCalls.find((c) => c.sql.includes('INSERT INTO') && (c.parameters || []).some((p) => p.name === 'spec'));
      assert.ok(insert, `an implement row is inserted: ${JSON.stringify(data)} ${made.sqlCalls.map((c) => c.sql.slice(0, 60)).join(' | ')} jobs=${made.jobs.length}`);
      const used = insert.parameters.find((p) => p.name === 'uc');
      assert.equal(used.value, held);
    } finally {
      await srv.close();
    }
  });
}

test('UPG-02: only the retired Generate Use Cases operation is refused; Discover and Match launches from a v1.6.0 workspace still pass', () => {
  const { sanitizeInspireNotebookJobParams } = require('../lib/inspireJobParams');
  for (const op of ['Discover Use Cases', 'Match Use Cases']) assert.doesNotThrow(() => sanitizeInspireNotebookJobParams({ '15_operation': op }), op);
});
