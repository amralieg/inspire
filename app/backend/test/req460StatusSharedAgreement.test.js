const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');
const { makeApp, listen } = require('./support/implementApp');

const OWNER = ['owner', 'example.com'].join('@');
const DB = { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42' };
const specFor = (id, name) => I.validateImplementSpec({
  use_case_id: id, use_case_name: name, config: { warehouse_id: 'wh1', result_table: `main.inspire.${id.toLowerCase().replace('-', '_')}_out` },
  outputs: { dashboard: true, inspire_url: 'https://inspire.example.com' },
}).spec;
const built = (id, name) => ({
  session_id: '42', use_case_id: id, spec_version: 1, status: 'ready', created_by: OWNER, updated_at: '2026-10-21T04:00:00Z',
  spec_json: JSON.stringify(specFor(id, name)), app_name: 'churn-desk', asset_status: JSON.stringify({ notebook: { state: 'ready', spec_version: 1 } }),
});
const ROWS = [built('N01-U01', 'Predict churn'), built('N01-U02', 'Forecast demand')];

async function uninstalled(extra) {
  const made = makeApp({ history: ROWS, registry: ROWS, useCases: [{ id: 'N01-U01', use_case: 'Predict churn' }, { id: 'N01-U02', use_case: 'Forecast demand' }],
    appsByName: { 'churn-desk': { name: 'churn-desk', url: 'https://churn-desk.example.com' } } });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/submit`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': OWNER },
      body: JSON.stringify({ ...DB, ...extra, spec: { ...specFor('N01-U01', 'Predict churn'), based_on_version: 1, uninstall: true } }) });
    assert.equal(resp.status, 200);
    return made.jobs.length;
  } finally {
    await srv.close();
  }
}

test('REQ-460-status: only the person\'s explicit agreement uninstalls the use cases that share the App (must-keep)', async () => {
  assert.equal(await uninstalled({ uninstall_shared: true }), 2);
});

test('REQ-460-status: anything short of agreement leaves the other use case installed (must-fail planted: "true", 1, "yes", absent)', async () => {
  for (const planted of [{ uninstall_shared: 'true' }, { uninstall_shared: 1 }, { uninstall_shared: 'yes' }, {}]) {
    assert.equal(await uninstalled(planted), 1, JSON.stringify(planted));
  }
});
