const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const I = require('../lib/inspireImplement');
const { makeApp, listen } = require('./support/implementApp');

const PERSON = 'person-tok';
const TABLE = 'main.s.orders';
const GROUPS = [{ column: 'brand_name', op: 'in', values: ['Tokyo Tidbits', 'Golden Gate Ginger'], group: true }];
const lib = (name) => import(pathToFileURL(path.resolve(__dirname, '..', '..', 'frontend', 'src', 'lib', name)).href);

test('Load groups counts one column top 500 by row count, and leaves the null group out', () => {
  const st = I.groupCountsStatement(TABLE, ['brand_name'], { top: 500 });
  assert.match(st.sql, /ORDER BY records DESC/);
  assert.match(st.sql, /LIMIT 501/, 'one row over the cap, so the route can tell the list was cut');
  assert.match(st.sql, /`brand_name` IS NOT NULL/);
});

test('Load groups on a second column reads only the rows inside the groups already picked', () => {
  const st = I.groupCountsStatement(TABLE, ['location'], { top: 500, filters: GROUPS });
  assert.match(st.sql, /CAST\(`brand_name` AS STRING\) IN \(/);
  assert.deepEqual(st.parameters.map((p) => p.value), ['Tokyo Tidbits', 'Golden Gate Ginger']);
});

test('the group-counts route caps Load groups at 500 and sends the picked groups as the App (REQ-418)', async () => {
  const groupCounts = Array.from({ length: 501 }, (_, i) => ({ brand_name: `brand ${i}`, records: String(1000 - i) }));
  const made = makeApp({ forwardedToken: PERSON, groupCounts });
  const srv = await listen(made.app);
  let body;
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/group-counts?warehouse_id=wh1`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ table: TABLE, columns: ['brand_name'], filters: GROUPS, top: 500 }),
    });
    assert.equal(resp.status, 200);
    body = await resp.json();
  } finally {
    await srv.close();
  }
  assert.equal(body.groups.length, 500, 'at most 500 values are returned');
  assert.equal(body.truncated, true, 'the list says it was cut');
  assert.equal(body.groups[0].brand_name, 'brand 0');
  const call = made.sqlCalls.find((c) => /ORDER BY records DESC/.test(c.sql));
  assert.ok(call, 'the top-500 statement ran');
  assert.equal(call.token, 'tok', 'it runs as the App, not the person (REQ-418, D-SL-10B)');
  assert.ok(call.parameters.some((p) => p.value === 'Tokyo Tidbits'), 'the picked group narrows the statement');
});

test('the grouping profile reads only the rows inside the Launch scope of its table', async () => {
  const made = makeApp({
    forwardedToken: PERSON, forwardedEmail: 'amr@example.com',
    useCase: { id: 'N01-U01', primary_table: TABLE, tables_involved: TABLE, analytics_technique: 'Anomaly Detection' },
    session: {
      business_name: 'Acme', tables_str: TABLE, catalogs: '', schemas_str: '', inspire_database_name: 'main.inspire', generation_path: '/tmp/out',
      table_scope: JSON.stringify({ [TABLE]: { columns: ['brand_name', 'location'], rows: [{ column: 'brand_name', op: '=', values: ['Tokyo Tidbits'] }] } }),
    },
  });
  const srv = await listen(made.app);
  try {
    await fetch(`${srv.url}/api/grouping/profile`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ inspire_database: 'main.inspire', session_id: '42', use_case_id: 'N01-U01', warehouse_id: 'wh1' }),
    });
  } finally {
    await srv.close();
  }
  const scoped = made.sqlCalls.filter((c) => c.sql.includes('(SELECT `brand_name`, `location` FROM `main`.`s`.`orders` WHERE'));
  assert.ok(scoped.length >= 1, `the profile statements read the scoped rows and columns (${scoped.length} found)`);
  assert.ok(!made.sqlCalls.some((c) => c.sql.includes('SELECT * FROM `main`.`s`.`orders`')), 'no profile statement reads every column of the table');
  assert.ok(scoped.every((c) => c.parameters.some((p) => p.value === 'Tokyo Tidbits')), 'every scoped statement carries the scope value');
});

test('the label names only the picked groups: one to three joined, more than three as the first two and N more; a typed row filter does not (REQ-125, D-AMR-02)', async () => {
  const T = await lib('tableScope.js');
  const W = await lib('implementWizard.js');
  const groupsOf = (values) => ({ [TABLE]: { columns: ['brand_name'], rows: [{ column: 'brand_name', op: 'in', values, group: true }] } });
  const filterOnly = { [TABLE]: { columns: ['brand_name'], rows: [{ column: 'brand_name', op: '=', values: ['Northwind'] }] } };
  assert.equal(W.groupLabelOf(['Tokyo Tidbits']), 'Tokyo Tidbits');
  assert.equal(W.groupLabelOf(['Tokyo Tidbits', 'Golden Gate Ginger']), 'Tokyo Tidbits and Golden Gate Ginger');
  assert.equal(W.groupLabelOf(['A', 'B', 'C']), 'A, B and C');
  assert.equal(W.groupLabelOf(['A', 'B', 'C', 'D', 'E']), 'A and B and 3 more');
  assert.deepEqual(T.filterValuesOf(filterOnly, [TABLE]), [], 'a typed row filter does not feed the label, only picked Row Groups do'); // D-AMR-02: REQ-125 (only row groups label) wins over REQ-612 G9' (old: ['Northwind'], an is filter feeds the label)
  assert.deepEqual(T.filterValuesOf(groupsOf(['Tokyo Tidbits']), [TABLE]), ['Tokyo Tidbits']);
  assert.deepEqual(JSON.parse(T.serializeTableScopes(filterOnly, [TABLE], 'Anything')), { [TABLE]: { columns: ['brand_name'], rows: [{ column: 'brand_name', op: '=', values: ['Northwind'] }] }, use_case_label: 'Anything' },
    'the label is written with an is filter, no group needed'); // sync REQ-612 21db30d4f
});

test('REQ-380: the group-counts route on a populated column returns each group with its numeric count and no empty reason', async () => {
  const made = makeApp({ forwardedToken: PERSON, groupCounts: [{ brand_name: 'Tokyo Tidbits', records: '41' }, { brand_name: 'Golden Gate Ginger', records: '7' }] });
  const srv = await listen(made.app);
  let body;
  try {
    const resp = await fetch(`${srv.url}/api/inspire/implement/group-counts?warehouse_id=wh1`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ table: TABLE, columns: ['brand_name'], filters: [], top: 500 }),
    });
    assert.equal(resp.status, 200);
    body = await resp.json();
  } finally {
    await srv.close();
  }
  assert.deepEqual(body.groups, [{ brand_name: 'Tokyo Tidbits', records: 41 }, { brand_name: 'Golden Gate Ginger', records: 7 }]);
  assert.equal(body.reason, '');
  assert.equal(body.truncated, false);
});
