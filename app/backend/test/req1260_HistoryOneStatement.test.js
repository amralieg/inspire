const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01&result_table=main.inspire.churn_out';
const SOURCE = 'main.s.orders';
const reads = (sqlCalls) => sqlCalls.filter((c) => c.sql.includes('__inspire_implement') && c.sql.includes('FROM') && !c.sql.startsWith('DESCRIBE') && c.sql.includes('ORDER BY use_case_id'));

async function preflight(history) {
  const { app, sqlCalls } = makeApp({ useCase: { id: 'N01-U01', use_case: 'Assess water assets', primary_table: SOURCE, tables_involved: SOURCE },
    tokenKind: 'app', forwardedToken: 'person-tok', readableTables: { tok: [SOURCE] }, history });
  const srv = await listen(app);
  try {
    const r = await fetch(`${srv.url}/api/inspire/implement/preflight?${Q}`);
    return { data: await r.json(), sqlCalls };
  } finally { await srv.close(); }
}

test('REQ-1260: a cold preflight of a never-built use case reads the build history with one statement naming both id forms', async () => {
  const { data, sqlCalls } = await preflight([]);
  assert.equal(data.checks.sources.ok, true);
  const found = reads(sqlCalls);
  assert.equal(found.length, 1, found.map((c) => JSON.stringify(c.parameters)).join(' | '));
  assert.deepEqual(found[0].parameters.filter((p) => p.name.startsWith('uc')).map((p) => p.value).sort(), ['AI01-UC01', 'N01-U01']);
});

test('REQ-1260: a session saved under the other id form still finds its build history in that one statement', async () => {
  const { data, sqlCalls } = await preflight([{ session_id: 42, use_case_id: 'AI01-UC01', spec_version: 1, spec_json: { config: { result_table: 'main.inspire.churn_out' } } }]);
  assert.equal(data.checks.sources.ok, true);
  assert.equal(reads(sqlCalls).length, 1);
});
