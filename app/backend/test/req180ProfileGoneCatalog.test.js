const test = require('node:test');
const assert = require('node:assert/strict');
const { makeApp, listen } = require('./support/implementApp');

const TABLE = 'amr_ali.sales.orders';
const gone = (view) => `[TABLE_OR_VIEW_NOT_FOUND] The table or view \`amr_ali\`.\`information_schema\`.\`${view}\` cannot be found. SQLSTATE: 42P01; line 1 pos 24`;
const ASK = { inspire_database: 'main.inspire', session_id: '42', use_case_id: 'N01-U01', warehouse_id: 'wh1' };
const COLUMNS = [{ column_name: 'order_id', data_type: 'STRING', ordinal_position: 1 }, { column_name: 'region', data_type: 'STRING', ordinal_position: 2 }];

async function profile(statements) {
  const made = makeApp({ forwardedToken: 'person-tok', forwardedEmail: 'amr@x', useCase: { id: 'N01-U01', primary_table: TABLE, tables_involved: TABLE, analytics_technique: 'Anomaly Detection' }, statements });
  const srv = await listen(made.app);
  try {
    const resp = await fetch(`${srv.url}/api/grouping/profile`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ASK) });
    return { status: resp.status, data: await resp.json() };
  } finally {
    await srv.close();
  }
}

test('REQ-180 sweep: the Data groups profile of a table in a gone catalog names the picked table, never information_schema.columns', async () => {
  const got = await profile({ 'information_schema.columns': () => { throw new Error(gone('columns')); } });
  assert.equal(got.status, 400, JSON.stringify(got.data));
  assert.match(got.data.error, /amr_ali\.sales\.orders|`amr_ali`\.`sales`\.`orders`/);
  assert.doesNotMatch(got.data.error, /information_schema/);
});

test('REQ-180 sweep: a gone catalog on the declared-keys read of the profile never reaches the person as information_schema', async () => {
  const got = await profile({
    'information_schema.table_constraints': () => { throw new Error(gone('table_constraints')); },
    'information_schema.columns': () => ({ rows: COLUMNS, manifest: {} }),
  });
  assert.doesNotMatch(JSON.stringify(got.data), /information_schema/);
});
