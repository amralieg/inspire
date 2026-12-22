const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01&result_table=main.inspire.churn_out';
const SOURCES = ['main.s.orders'];

async function preflight(policyAnswer) {
  const { app } = makeApp({ useCase: { id: 'N01-U01', use_case: 'Assess water assets', primary_table: SOURCES[0], tables_involved: SOURCES.join(',') },
    tokenKind: 'app', forwardedToken: 'person-tok', readableTables: { tok: SOURCES },
    workspace: async ({ path }) => (/\/unity-catalog\/policies\/table\//i.test(path) ? policyAnswer : undefined) });
  const srv = await listen(app);
  try {
    const r = await fetch(`${srv.url}/api/inspire/implement/preflight?${Q}`);
    return await r.json();
  } finally { await srv.close(); }
}

test('REQ-1116: an App that reads every source table is not refused when the policy read fails for a reason no grant fixes (scope refusal)', async () => {
  const data = await preflight([{ error_code: 'PERMISSION_DENIED', message: 'Provided OAuth token does not have required scopes: unity-catalog' }, 403]);
  assert.equal(data.checks.sources.ok, true, JSON.stringify(data.checks.sources));
  assert.equal(data.app_unreadable || null, null);
});

test('REQ-1116: an App that reads every source table is not refused when the policy read fails with a server error', async () => {
  const data = await preflight([{ error_code: 'INTERNAL_ERROR', message: 'try again' }, 503]);
  assert.equal(data.checks.sources.ok, true, JSON.stringify(data.checks.sources));
});

test('REQ-1116 must-keep: a policy read refused for a missing READ METADATA grant is still a Permission Required', async () => {
  const data = await preflight([{ error_code: 'PERMISSION_DENIED', message: 'User does not have READ METADATA on Table' }, 403]);
  assert.equal(data.checks.sources.ok, false);
});
