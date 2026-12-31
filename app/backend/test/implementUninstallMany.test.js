// REQ-802: bulk Uninstall of the ticked use cases' Apps: the plan names the built ones and the unticked sharers (REQ-460),
// and each row queues the same Uninstall version the single path queues (the run that deletes the App, its jobs, pipelines and schedule).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I = require('../lib/inspireImplement');
const { makeApp, listen } = require('./support/implementApp');

const OWNER = ['owner', 'example.com'].join('@');
const DB = { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42' };
const specFor = (id, name) => I.validateImplementSpec({
  use_case_id: id, use_case_name: name, config: { warehouse_id: 'wh1', result_table: `main.inspire.${id.toLowerCase().replace('-', '_')}_out` },
  outputs: { dashboard: true, inspire_url: 'https://inspire.example.com' },
}).spec;
const built = (id, name, app) => ({
  session_id: '42', use_case_id: id, spec_version: 1, status: 'ready', created_by: OWNER, updated_at: '2026-10-21T04:00:00Z',
  spec_json: JSON.stringify(specFor(id, name)), app_name: app,
  asset_status: JSON.stringify({ notebook: { state: 'ready', spec_version: 1 } }),
});
const A = built('N01-U01', 'Predict churn', 'churn-desk');
const B = built('N01-U02', 'Forecast demand', 'churn-desk');
const C = built('N01-U03', 'Rank leads', 'leads-desk');
// REQ-1469: a version built with a vibe still uninstalls: the Uninstall version does not copy that action.
const V = { ...built('N01-U05', 'Vibed', 'leads-desk'),
  spec_json: JSON.stringify(I.validateImplementSpec({ use_case_id: 'N01-U05', use_case_name: 'Vibed', vibes: 'Show the top accounts by risk',
    config: { warehouse_id: 'wh1', result_table: 'main.inspire.n01_u05_out' }, outputs: { dashboard: true, inspire_url: 'https://inspire.example.com' } }).spec) };
const USE_CASES = [{ id: 'N01-U01', use_case: 'Predict churn' }, { id: 'N01-U02', use_case: 'Forecast demand' }, { id: 'N01-U03', use_case: 'Rank leads' }, { id: 'N01-U04', use_case: 'Never built' }, { id: 'N01-U05', use_case: 'Vibed' }];

async function post(route, body) {
  const made = makeApp({ history: [A, B, C, V], registry: [A, B, C, V], useCases: USE_CASES,
    appsByName: { 'churn-desk': { name: 'churn-desk', url: 'https://churn-desk.example.com' }, 'leads-desk': { name: 'leads-desk', url: 'https://leads-desk.example.com' } } });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/${route}`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': OWNER }, body: JSON.stringify({ ...DB, ...body }) });
    const specs = made.sqlCalls.filter((c) => String(c.sql).includes('INSERT INTO') && (c.parameters || []).some((p) => p.name === 'spec'))
      .map((c) => JSON.parse(c.parameters.find((p) => p.name === 'spec').value));
    return { status: resp.status, data: await resp.json(), specs, jobs: made.jobs };
  } finally {
    await srv.close();
  }
}

test('the plan marks which ticked use cases are built and lists the unticked ones that share their App', async () => {
  const got = await post('uninstall-plan', { use_case_ids: ['N01-U01', 'N01-U04'] });
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.deepEqual(got.data.items, [{ use_case_id: 'N01-U01', built: true }, { use_case_id: 'N01-U04', built: false }]);
  assert.deepEqual(got.data.shared.map((u) => u.use_case_id), ['N01-U02']);
});

test('a sharer that is ticked too is not listed twice', async () => {
  const got = await post('uninstall-plan', { use_case_ids: ['N01-U01', 'N01-U02'] });
  assert.deepEqual(got.data.shared, []);
});

test('uninstall-one queues one Uninstall version and run, the same version the single path queues', async () => {
  const got = await post('uninstall-one', { use_case_id: 'N01-U03' });
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.deepEqual(got.specs.map((s) => [s.use_case_id, s.uninstall]), [['N01-U03', true]]);
  assert.equal(got.jobs.length, 1);
});

test('REQ-1469: uninstall-one of a version built with a vibe queues the Uninstall version (must-fail on the base: 400 "cannot also rebuild, vibe")', async () => {
  const got = await post('uninstall-one', { use_case_id: 'N01-U05' });
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.deepEqual(got.specs.map((s) => [s.use_case_id, s.uninstall, s.vibes]), [['N01-U05', true, undefined]]);
});

test('a use case with nothing built fails on its own row, with a plain message', async () => {
  const got = await post('uninstall-one', { use_case_id: 'N01-U04' });
  assert.equal(got.status, 400);
  assert.match(got.data.error || got.data.message || JSON.stringify(got.data), /nothing to uninstall/);
  assert.equal(got.jobs.length, 0);
});

test('the run an Uninstall version starts deletes the App, its jobs, pipelines and schedule', () => {
  const src = fs.readFileSync(path.join(__dirname, '..', '..', 'inspire_lib.py'), 'utf8');
  const body = src.slice(src.indexOf('def _implement_uninstall('), src.indexOf('def _implement_warehouse_note('));
  assert.match(body, /_implement_delete_outputs\(/, 'the App and the other outputs');
  assert.match(body, /jobs\/delete/, 'the use case job, which holds the schedule');
  assert.match(body, /_implement_delete_build_jobs\(/, 'the build jobs of every version');
  assert.match(src, /def _implement_lakebase_sync_off/, 'the Lakebase sync pipeline is taken off the job with the App');
});
