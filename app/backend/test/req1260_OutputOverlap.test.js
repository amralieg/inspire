const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');
const I = require('../lib/inspireImplement');

const SOURCE = 'main.s.orders';
const SHARED = I.sharedDefaultResultTable('main.inspire', 'N01-U01');
const Q = `inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01&result_table=${SHARED}`;
const reads = (sqlCalls) => sqlCalls.filter((c) => c.sql.includes('__inspire_implement') && c.sql.includes('FROM') && !c.sql.startsWith('DESCRIBE') && c.sql.includes('ORDER BY use_case_id'));

test('REQ-1260: a preflight of the shared default result table reads the build history once, not again for the move check', async () => {
  const { app, sqlCalls } = makeApp({ useCase: { id: 'N01-U01', use_case: 'Assess water assets', primary_table: SOURCE, tables_involved: SOURCE },
    tokenKind: 'app', forwardedToken: 'person-tok', readableTables: { tok: [SOURCE] },
    history: [{ session_id: 42, use_case_id: 'N01-U01', spec_version: 1, spec_json: { config: { result_table: SHARED } } }] });
  const srv = await listen(app);
  try {
    const r = await fetch(`${srv.url}/api/inspire/implement/preflight?${Q}`);
    assert.equal(r.status, 200);
    await r.json();
    assert.equal(reads(sqlCalls).length, 1);
  } finally { await srv.close(); }
});
