// FX-34b (REQ-078, REQ-096, REQ-451): the one run value also carries what was saved, the non-money kinds, and the number of MVPs it is from.
const test = require('node:test');
const { HOST } = require('./support/testHost'); // sync Q-C22-5
const assert = require('node:assert/strict');
const VT = require('../lib/valueTotals');

const measured = { verb: 'REDUCE COST', entries: [{ kind: 'money', unit: 'AED', amount: 9000 }] };
const ledger = {
  a: { at_stake: [{ kind: 'money', unit: 'AED', amount: 6000 }, { kind: 'time', unit: 'hours', amount: 80 }], saved: [{ kind: 'money', unit: 'AED', amount: 1000 }], measured: true },
  b: { at_stake: [{ kind: 'money', unit: 'AED', amount: 3000 }, { kind: 'time', unit: 'hours', amount: 40 }], saved: [{ kind: 'money', unit: 'AED', amount: 500 }], measured: true },
  c: { at_stake: [], saved: [], measured: false },
};
const run = () => VT.runOf({ ids: ['a', 'b', 'c'], saved: new Map(), estimates: {}, measured: { a: measured, b: measured }, noTable: new Set(), ledger });

test('the run value carries saved, the non-money kinds and the MVP count', () => {
  const v = VT.runValueOf(run().use_cases);
  assert.deepEqual(v.saved, [{ kind: 'money', unit: 'AED', amount: 1500 }]);
  assert.deepEqual(v.kinds, [{ kind: 'time', unit: 'hours', amount: 120 }]);
  assert.equal(v.n_mvps, 2);
});

test('a run with no measured MVP has none of them, and the old reply is unchanged', () => {
  const v = VT.runValueOf(VT.runOf({ ids: ['a'], saved: new Map(), estimates: {}, noTable: new Set() }).use_cases);
  assert.deepEqual([v.saved, v.kinds, v.n_mvps], [[], [], 0]);
  assert.deepEqual(VT.runValueOf({}).totals, []);
});

test('several runs merge to one value that adds saved, kinds and MVPs', () => {
  const one = run().use_cases;
  const v = VT.mergedRunValueOf([one, run().use_cases]);
  assert.deepEqual(v.saved, [{ kind: 'money', unit: 'AED', amount: 3000 }]);
  assert.deepEqual(v.kinds, [{ kind: 'time', unit: 'hours', amount: 240 }]);
  assert.equal(v.n_mvps, 4);
});

// REQ-103 (c19_fx): the server attaches the rates it used to the run value, from fxRates.js (today's, else saved averages); typed wins.
const mixedUse = { a: { status: 'calculated', currency: 'AED', amount: 1000, calculated: 1000, estimated: 0 }, b: { status: 'calculated', currency: 'USD', amount: 500, calculated: 500, estimated: 0 } };
const FXR = require('../lib/fxRates');
const bothRates = async (fetchImpl, sourceUrl) => {
  const v = VT.runValueOf(mixedUse);
  const fx = await FXR.currencyRates({ base: v.totals[0].currency, codes: v.totals.map((t) => t.currency), fetchImpl, sourceUrl });
  return { v, fx };
};
test('REQ-103: online, the run value carries today\'s rates and says so', async () => {
  const { v, fx } = await bothRates(async () => ({ ok: true, json: async () => ({ date: '2026-12-01', rates: { AED: 3.6725, USD: 1 } }) }), 'http://fx.test');
  const out = VT.withFx(v, fx);
  assert.equal(out.rates_source, 'today');
  assert.equal(out.currency, v.totals[0].currency);
  assert.deepEqual(out.rates, fx.rates);
});
test('REQ-103: a typed rate wins over today\'s for that code', async () => {
  const { v, fx } = await bothRates(async () => ({ ok: true, json: async () => ({ date: '2026-12-01', rates: { AED: 3.6725, USD: 1 } }) }), 'http://fx.test');
  const base = v.totals[0].currency;
  const other = v.totals.find((t) => t.currency !== base).currency;
  const out = VT.withFx(v, fx, { [other]: 9 });
  assert.equal(out.rates[other], 9);
  assert.equal(out.rates_source, 'typed');
});
test('REQ-103: offline, the rates are the saved averages', async () => {
  const { v, fx } = await bothRates(async () => { throw new Error('offline'); }, 'http://fx.test');
  const out = VT.withFx(v, fx);
  assert.equal(out.rates_source, 'average');
  assert.deepEqual(out.rates, fx.rates);
});
test('REQ-103: a code with no rate anywhere has no rate, so the per-currency sum stays', async () => {
  const v = VT.runValueOf({ ...mixedUse, c: { status: 'calculated', currency: 'ZZZ', amount: 5, calculated: 5, estimated: 0 } });
  const fx = await FXR.currencyRates({ base: v.totals[0].currency, codes: v.totals.map((t) => t.currency), fetchImpl: async () => { throw new Error('offline'); }, sourceUrl: 'http://fx.test' });
  assert.equal(VT.withFx(v, fx).rates.ZZZ, undefined);
});

// REQ-103 (c19_fx2): the rates a user typed live in each use case's spec.money.rates; the route the App reads run values from returns them.
const http = require('node:http');
const { startInspire } = require('./support/serverProcess');
const saved = (id, currency, amount) => [id, '1', JSON.stringify({ shape: 2, currency, calculated: true, plan: { basis: 'use_case', use_case_id: id, table: `c.s.t_${id}`, drivers: [] } }),
  JSON.stringify({ verb: 'REDUCE COST', calculated: true, currency, total: { unit: currency, amount }, parts: [{ id: 'p', verb: 'REDUCE COST', amount }] }), '2026-11-21 10:00:00', 'p@example.com', ''];
const typedSpec = (rates, base = 'USD') => JSON.stringify({ money: { currency: 'convert', base, rates }, config: { result_table: 'c.s.r' } });
const RUNS = { 42: [saved('A', 'USD', 6800000), saved('B', 'AED', 2400000)], 43: [saved('D', 'USD', 6800000), saved('E', 'AED', 2400000)] };
const SPECS = { 42: [['A', typedSpec({ AED: 0.3 }), '2026-11-21 10:00:00'], ['B', typedSpec({ AED: 0.25 }), '2026-11-22 10:00:00']], 43: [] };
const warehouse = () => new Promise((resolve) => {
  const server = http.createServer((req, res) => {
    let body = '';
    req.on('data', (c) => { body += c; });
    req.on('end', () => {
      const sent = body ? JSON.parse(body) : {};
      const sql = String(sent.statement || '');
      const sid = (/session_id = (\d+)/.exec(sql) || [])[1] || String((sent.parameters || [])[0]?.value);
      let out = { columns: ['x'], rows: [] };
      if (/schemas_str, tables_str FROM/.test(sql)) out = { columns: ['session_id', 'catalogs', 'schemas_str', 'tables_str'], rows: [[sid, '', '', 'main.s.t']] };
      else if (sql.includes('__inspire_value_answers')) out = { columns: ['use_case_id', 'version', 'answers', 'yearly', 'saved_at', 'saved_by', 'note'], rows: RUNS[sid] || [] };
      else if (sql.includes('spec_json')) out = { columns: ['use_case_id', 'spec', 'updated_at'], rows: SPECS[sid] || [] };
      else if (sql.includes('primary_table FROM')) out = { columns: ['id', 'primary_table'], rows: (RUNS[sid] || []).map((r) => [r[0], `c.s.t_${r[0]}`]) };
      else if (sql.includes('business_domain')) out = { columns: ['id', 'business_domain', 'value_estimate'], rows: (RUNS[sid] || []).map((r) => [r[0], 'D', null]) };
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ statement_id: 's', status: { state: 'SUCCEEDED' }, manifest: { schema: { columns: out.columns.map((name) => ({ name })) }, total_chunk_count: 1 }, result: { data_array: out.rows } }));
    });
  });
  server.listen(0, HOST, () => resolve({ server, url: `http://${HOST}:${server.address().port}` }));
});
test('REQ-103: typed rates in the use cases\' specs reach the run value; the latest edit wins; no typed rows keeps today\'s or the average', async () => {
  const wh = await warehouse();
  const app = await startInspire({ DATABRICKS_HOST: wh.url, DATABRICKS_TOKEN: 'test-token', NODE_ENV: 'test' });
  try {
    const get = async (sid) => (await (await fetch(`${app.url}/api/inspire/value/totals?inspire_database=c.s&warehouse_id=w1&session_id=${sid}`, { headers: { 'x-forwarded-email': 'person@example.com', 'x-forwarded-access-token': 'person-token' } })).json()).run_value;
    const typed = await get(42);
    assert.equal(typed.totals.length, 2);
    assert.equal(typed.rates_source, 'typed');
    assert.equal(typed.currency, 'USD');
    assert.equal(typed.rates.AED, 0.25);
    const none = await get(43);
    assert.ok(['today', 'average'].includes(none.rates_source), none.rates_source);
  } finally {
    await app.stop();
    await new Promise((resolve) => wh.server.close(resolve));
  }
});
