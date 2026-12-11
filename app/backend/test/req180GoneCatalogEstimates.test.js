// REQ-180: a result table whose catalog is gone has no KPI baseline; the estimates route says so instead of failing on the information_schema read.
const test = require('node:test');
const { HOST } = require('./support/testHost'); // sync Q-C22-5
const assert = require('node:assert/strict');
const http = require('node:http');
const { startInspire } = require('./support/serverProcess');
const { full: DISCLAIMER } = require('../lib/valueDisclaimer.json');

const LEDGER = '`c`.`s`.`__inspire_value_ledger`';
const SESSIONS = '`c`.`s`.`__inspire_session`';
const QUERY = 'inspire_database=c.s&warehouse_id=w1';
const SESSION_COLUMNS = ['part', 'use_case_id', 'kind', 'currency', 'unit', 'amount', 'measured'];
const RUN_COLUMNS = ['part', 'session_id', 'kind', 'currency', 'unit', 'amount'];
const TOTAL_COLUMNS = ['part', 'kind', 'currency', 'unit', 'amount'];
const COUNT_COLUMNS = ['runs', 'businesses'];

const SESSION_ROWS = [
  ['stake', 'N01-U01', 'money', 'EUR', null, '1000', '1'],
  ['stake', 'N02-U01', 'money', 'USD', null, '500', '1'],
  ['stake', 'N03-U01', 'time', null, 'hours', '4', '1'],
  ['stake', 'N04-U01', 'time', null, 'days', '2', '1'],
  ['stake', 'N07-U01', 'money', 'EUR', null, null, '0'],
  ['saved', 'N01-U01', 'money', 'EUR', null, '250', '0'],
  ['saved', 'N02-U01', 'money', 'USD', null, '75', '0'],
];
const RUN_ROWS = [
  ['stake', '41', 'money', 'EUR', null, '100'],
  ['stake', '42', 'money', 'USD', null, '300'],
  ['stake', '42', 'time', null, 'hours', '2'],
  ['saved', '42', 'time', null, 'hours', '1'],
  ['measured', '41', null, null, null, '1'],
  ['measured', '42', null, null, null, '2'],
];
const TOTAL_ROWS = [['stake', 'money', 'EUR', null, '350'], ['saved', 'money', 'EUR', null, '30']];
// REQ-078: the use cases of the session with their domains, and each built use case's latest spec (its Measure rule and result table).
const USE_CASE_ROWS = [['N01-U01', 'Sales'], ['N01-U02', 'Sales'], ['N05-U01', 'Sales'], ['N07-U01', 'Finance']];
const SALES_RULE = { use_case_name: 'Sales App', money: { currency: 'convert', base: 'AED', value: { method: 'fixed', amount: 50, currency: 'AED' } } };
const SPEC_ROWS = [
  ['N01-U01', JSON.stringify({ ...SALES_RULE, config: { result_table: 'c.s.orders' } })],
  ['N05-U01', JSON.stringify({ use_case_name: 'Sales App', money: SALES_RULE.money, config: { result_table: 'c.s.orders' } })],
];

function fakeWarehouse() {
  const state = { statements: [], missingLedger: false, goneCatalog: false };
  const answer = (sql) => {
    // SEC-02: the session check reads the scope row (one readable table) and probes the table with the person's token.
    if (/schemas_str, tables_str FROM/.test(sql)) return { columns: ['session_id', 'catalogs', 'schemas_str', 'tables_str'], rows: ((/session_id (?:=|IN) \(?([\d, ]+)\)?/.exec(sql) || [])[1] || '').split(',').map((x) => x.trim()).filter(Boolean).map((id) => [id, '', '', 'main.s.t']) };
    if (sql.includes(`FROM ${LEDGER}`) && state.missingLedger) {
      return { failed: `[TABLE_OR_VIEW_NOT_FOUND] The table or view ${LEDGER} cannot be found.` };
    }
    if ((sql.includes('FROM `c`.`s`.`__inspire_session` ORDER BY create_at DESC') || sql.includes('business_rank'))) {
      const ids = state.manySessions ? Array.from({ length: 21 }, (_, i) => [String(100 + i)]) : [['42'], ['43']];
      return { columns: ['session_id'], rows: ids };
    }
    // FX-34: the run value (valueTotals) reads the session row for its Data Filters when a use case is measured.
    if (sql.includes('FROM `c`.`s`.`__inspire_session` WHERE session_id =')) return { columns: ['session_id', 'table_scope'], rows: [[/session_id = (\d+)/.exec(sql)[1], '']] };
    if (sql.includes('SELECT id, business_domain, CAST(value_estimate AS STRING) AS value_estimate FROM')) return { columns: ['id', 'business_domain', 'value_estimate'], rows: USE_CASE_ROWS };
    if (sql.includes('PARTITION BY use_case_id ORDER BY spec_version')) return { columns: ['use_case_id', 'spec'], rows: SPEC_ROWS };
    if (state.goneCatalog && sql.includes('information_schema.tables WHERE table_name IN')) return { failed: "[NO_SUCH_CATALOG_EXCEPTION] Catalog 'c' was not found." };
    if (sql.includes('information_schema.tables WHERE table_name IN')) return { columns: ['table_schema', 'table_name'], rows: [['s', 'orders_summary']] };
    if (sql.includes('_summary` WHERE use_case_id')) return { columns: ['t', 'use_case_id', 'kpi_baseline'], rows: [['c.s.orders', 'N05-U01', '120']] };
    if (sql.includes("'measured' AS part")) return { columns: RUN_COLUMNS, rows: RUN_ROWS };
    if (sql.includes("WHERE session_id = '")) return { columns: SESSION_COLUMNS, rows: SESSION_ROWS };
    if (sql.includes('latest_sessions AS')) return { columns: TOTAL_COLUMNS, rows: TOTAL_ROWS };
    if (sql.includes('COUNT(DISTINCT COALESCE')) return { columns: COUNT_COLUMNS, rows: [['3', '2']] };
    return { columns: ['x'], rows: [] };
  };
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      const sent = body ? JSON.parse(body) : {};
      state.statements.push(sent);
      const { columns, rows, failed } = answer(String(sent.statement || ''));
      res.setHeader('Content-Type', 'application/json');
      if (failed) {
        res.end(JSON.stringify({ statement_id: `s${state.statements.length}`, status: { state: 'FAILED', error: { message: failed } } }));
        return;
      }
      res.end(JSON.stringify({ statement_id: `s${state.statements.length}`, status: { state: 'SUCCEEDED' },
        manifest: { schema: { columns: columns.map((name) => ({ name })) }, total_chunk_count: 1 }, result: { data_array: rows } }));
    });
  });
  return new Promise((resolve) => server.listen(0, HOST, () => resolve({ server, state, url: `http://${HOST}:${server.address().port}` })));
}

let warehouse;
let app;
test.before(async () => {
  warehouse = await fakeWarehouse();
  const inspire = await startInspire({ DATABRICKS_HOST: warehouse.url, DATABRICKS_TOKEN: 'test-token', NODE_ENV: 'test' });
  app = {
    get: async (route) => {
      const resp = await fetch(`${inspire.url}${route}`, { headers: { 'x-forwarded-email': 'person@example.com', 'x-forwarded-access-token': 'person-token' } });
      return { status: resp.status, body: await resp.json() };
    },
    stop: inspire.stop,
  };
});
test.after(async () => {
  if (app) await app.stop();
  if (warehouse) await new Promise((resolve) => warehouse.server.close(resolve));
});

const reset = ({ missingLedger = false, manySessions = false, goneCatalog = false } = {}) => {
  warehouse.state.goneCatalog = goneCatalog;
  warehouse.state.statements.length = 0;
  warehouse.state.missingLedger = missingLedger;
  warehouse.state.manySessions = manySessions;
};
// SEC-02: the session check (the scope row and the LIMIT 0 probe of its table) is not part of the read being counted.
const statements = () => warehouse.state.statements.map((s) => s.statement).filter((sql) => !/schemas_str, tables_str FROM|LIMIT 0\s*$/.test(sql));

test('REQ-180: estimates still answer when the catalog of a result table is gone, with no baseline for that use case', async () => {
  reset({ goneCatalog: true });
  const { status, body } = await app.get(`/api/inspire/value/estimates?${QUERY}&session_id=42`);
  assert.equal(status, 200, JSON.stringify(body));
  assert.deepEqual(body.use_cases['N05-U01'], { status: 'no_baseline', app: 'Sales App' });
  assert.doesNotMatch(JSON.stringify(body), /information_schema|NO_SUCH_CATALOG/);
});
