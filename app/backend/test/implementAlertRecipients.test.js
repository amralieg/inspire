const test = require('node:test');
const assert = require('node:assert/strict');
const I = require('../lib/inspireImplement');
const { makeApp, listen } = require('./support/implementApp');

// REQ-1457: an alert emails only workspace users. A recipient who is not one used to be refused 11 minutes into the build, after the
// App, the Genie Agent and the notebook were built, so the MVP finished with an Alert count of 0. The plan and submit routes refuse it
// before any work starts, with the sentence the agent uses.
const OWNER = ['owner', 'example.com'].join('@');
const MEMBER = ['member', 'example.com'].join('@');
const OUTSIDER = ['outsider', 'example.com'].join('@');
const DB = { inspire_database: 'main.inspire', warehouse_id: 'wh1', session_id: '42' };
const specOf = (recipients) => ({
  use_case_id: 'N01-U01', use_case_name: 'Predict churn',
  config: { warehouse_id: 'wh1', result_table: 'main.inspire.churn_out' },
  outputs: { alert: true, alert_name: 'Churn alert', alert_recipients: recipients, inspire_url: 'https://inspire.example.com' },
});

// The workspace answers the SCIM user lookup the way Databricks does: one row for a user it knows, none otherwise.
function scim(users, seen) {
  return ({ path }) => {
    if (!path.includes('/scim/v2/Users')) return undefined;
    const asked = decodeURIComponent(path).match(/userName eq "([^"]+)"/);
    seen.push(asked && asked[1]);
    const row = asked && users.find((u) => u.toLowerCase() === asked[1].toLowerCase());
    return [{ Resources: row ? [{ userName: row, active: true }] : [] }, 200];
  };
}

async function ask(recipients, route) {
  const seen = [];
  const made = makeApp({ history: [], workspace: scim([OWNER, MEMBER], seen) });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}${route}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-email': OWNER }, body: JSON.stringify({ ...DB, spec: specOf(recipients) }),
    });
    return { status: resp.status, data: await resp.json(), seen, jobs: made.jobs.length };
  } finally {
    await srv.close();
  }
}

test('an alert recipient who is not a workspace user is refused before the build starts', async () => {
  for (const route of ['/api/inspire/implement/plan', '/api/inspire/implement/submit']) {
    const got = await ask([OUTSIDER], route);
    assert.deepEqual([got.status, got.data.error], [400, I.alertRecipientsRefusal([OUTSIDER])], `${route}: ${JSON.stringify(got.data)}`);
    assert.deepEqual(got.seen, [OUTSIDER], `${route} looked the recipient up`);
    assert.equal(got.jobs, 0, `${route} starts nothing`);
  }
  const both = await ask([MEMBER, OUTSIDER, 'other@example.com'], '/api/inspire/implement/plan');
  assert.equal(both.data.error, I.alertRecipientsRefusal([OUTSIDER, 'other@example.com']), 'only the unknown recipients are named');
});

test('workspace users as alert recipients pass (must-exclude), and the wording matches the agent refusal', async () => {
  const got = await ask([OWNER, MEMBER], '/api/inspire/implement/plan');
  assert.equal(got.status, 200, JSON.stringify(got.data));
  assert.equal(I.alertRecipientsRefusal([OUTSIDER]), `${OUTSIDER} is not a user of this workspace, and an alert emails only workspace users; change the alert recipients`);
  assert.equal(I.alertRecipientsRefusal(['a@example.com', 'b@example.com']), 'a@example.com, b@example.com are not users of this workspace, and an alert emails only workspace users; change the alert recipients');
});

test('REQ-1457: recipient lookup ignores case, and an outsider in capitals is still refused on both routes', async () => {
  const shout = (s) => s.toUpperCase();
  for (const route of ['/api/inspire/implement/plan', '/api/inspire/implement/submit']) {
    const ok = await ask([shout(MEMBER)], route);
    assert.notEqual(ok.status, 400, `${route}: ${JSON.stringify(ok.data)}`);
    const no = await ask([shout(OUTSIDER)], route);
    assert.equal(no.status, 400, `${route}: an outsider is refused`);
    assert.equal(no.jobs, 0, `${route} starts nothing`);
  }
});
