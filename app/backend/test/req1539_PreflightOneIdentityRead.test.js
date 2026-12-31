const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const Q = 'inspire_database=main.inspire&warehouse_id=wh1&session_id=42&use_case_id=N01-U01&result_table=main.inspire.churn_out';
const SOURCE = 'main.s.orders';

test('REQ-1539: a preflight reads the identity of one token once, however many stages need it', async () => {
  const { app, fetches } = makeApp({ useCase: { id: 'N01-U01', use_case: 'Assess water assets', primary_table: SOURCE, tables_involved: SOURCE }, tokenKind: 'app',
    forwardedToken: 'person-tok', readableTables: { tok: [SOURCE] } });
  const srv = await listen(app);
  try {
    const r = await fetch(`${srv.url}/api/inspire/implement/preflight?${Q}`);
    assert.equal(r.status, 200);
    await r.json();
    const mine = fetches.filter((f) => f.path.endsWith('/scim/v2/Me'));
    const tokens = new Set(mine.map((f) => f.token));
    assert.equal(mine.length, tokens.size);
  } finally { await srv.close(); }
});
