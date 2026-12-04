const test = require('node:test');
const assert = require('node:assert/strict');

// REQ-791 / REQ-793 (c36_links2, T-791-01): 5,047 tables in 12 catalogs (36 counted reads). The counter must not read "N of N" while work remains:
// the labels read is a counted step, and the whole answer comes back fast on the fake deps (no all-pairs scan after the last batch).
test('REQ-791: 5,000 tables in 36 counted reads answer in under 10 s, and the labels read is counted before the bar can read N of N', async () => {
  const LP = require('../lib/labelProgress');
  const real = LP.createLabelProgress;
  let last = null;
  LP.createLabelProgress = (...a) => { const p = real(...a); const u = p.update.bind(p); p.update = (id, v) => { last = { ...v }; u(id, v); }; return p; };
  const S = require('./support/serverApp');
  try {
    const CATALOGS = 12; const PER = 421;
    const tables = [];
    for (let c = 0; c < CATALOGS; c++) for (let i = 0; i < PER; i++) tables.push(`cat${c}.s${i % 30}.tbl${c}x${i}`);
    let atLabels = null;
    S.reset();
    S.state.sqlHook = (sql, body) => {
      if (/__inspire_table_labels/.test(sql)) { atLabels = last; return S.sqlResult(['level', 'object_fqn', 'env', 'label'], []); }
      if (!/information_schema/i.test(sql)) return null;
      if (/FOREIGN KEY/.test(sql)) return S.sqlResult(['table_schema', 'table_name', 'column_name', 'ref_catalog', 'ref_schema', 'ref_table', 'ref_column'], []);
      const ps = body.parameters || [];
      const rows = [];
      const cat = /`(cat\d+)`/.exec(sql)[1]; // the statements bind one s<i> per distinct schema: every table of those schemas answers
      const wanted = ps.filter((x) => /^s\d+$/.test(x.name)).map((x) => x.value);
      for (const [p, t] of tables.map((n) => n.split('.')).filter(([c, sc]) => c === cat && wanted.includes(sc)).map(([, sc, t]) => [{ value: sc }, t])) {
        const k = t.split('x')[1];
        if (/PRIMARY KEY/.test(sql)) { if (Number(k) % 2 === 0) rows.push([p.value, t, `${t}_id`]); continue; }
        for (const col of ['id', 'customer_id', 'date', 'created_at', `${t}_id`, `tbl0x${(Number(k) * 7 + 1) % PER}_id`]) rows.push([p.value, t, col]);
      }
      return S.sqlResult(['table_schema', 'table_name', 'column_name'], rows);
    };
    const started = Date.now();
    const got = await S.request('POST', `/api/relationships?warehouse_id=${S.APP_WAREHOUSE}`, { person: 'l@example.com', body: { tables, inspire_database: 'main.inspire', progress_id: '7910000000000001' } });
    const ms = Date.now() - started;
    assert.equal(got.status, 200, String(got.text).slice(0, 300));
    assert.ok(got.data.suggestions.length > 0);
    assert.ok(ms < 10000, `took ${ms} ms`);
    assert.ok(atLabels && atLabels.total > atLabels.done, `the labels read starts while the bar is short of its total: ${JSON.stringify(atLabels)}`);
  } finally { LP.createLabelProgress = real; S.stopServer(); }
});
