const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01&result_table=main.inspire.churn_out';
const SOURCES = ['main.s.orders', 'main.s.items', 'main.s.users'];

test('REQ-1260: a clean cold preflight probes every source table with one statement', async () => {
  const { app, sqlCalls } = makeApp({ useCase: { id: 'N01-U01', use_case: 'Assess water assets', primary_table: SOURCES[0], tables_involved: SOURCES.join(',') },
    tokenKind: 'app', forwardedToken: 'person-tok', readableTables: { tok: SOURCES } });
  const srv = await listen(app);
  try {
    const r = await fetch(`${srv.url}/api/inspire/implement/preflight?${Q}`);
    const data = await r.json();
    assert.equal(data.checks.sources.ok, true);
    const probes = sqlCalls.filter((c) => c.sql.includes('LIMIT 0') && SOURCES.some((t) => c.sql.includes(t.split('.')[2])) && !c.sql.includes('churn_out'));
    assert.equal(probes.length, 1, probes.map((p) => p.sql).join(' | '));
  } finally { await srv.close(); }
});
