const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const SPEC = {
  use_case_id: 'N01-U01',
  use_case_name: 'Predict churn',
  config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out' },
  outputs: { dashboard: true, alert: true, alert_recipients: ['a@example.com'] },
};

async function plan(spec) {
  const srv = await listen(makeApp({}).app);
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/plan`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42', spec }),
    });
    return { status: resp.status, data: await resp.json() };
  } finally {
    await srv.close();
  }
}

test('REQ-1405: the plan route of a first MVP build naming only Dashboard and Alert creates the App and its Genie Agent', async () => {
  const got = await plan(SPEC);
  assert.equal(got.status, 200, JSON.stringify(got.data));
  const created = JSON.stringify(got.data.summary);
  assert.match(created, /"app"/, created);
  assert.match(created, /genie_space/, created);
});

test('REQ-1405: must-keep: a first build that sets app false is not given an App', async () => {
  const got = await plan({ ...SPEC, outputs: { dashboard: true, alert: true, alert_recipients: ['a@example.com'], app: false } });
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.doesNotMatch(JSON.stringify(got.data.summary), /genie_space/);
});
