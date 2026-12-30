'use strict';
// d2 acceptance (REQ-587 W4, T-587-UI-04): the L1 catalog and L2 schema classification on top of the U8 v2 table classifier
// (lib/scopeClassify.js). Names and comments only, an unsure node is kept with the reason "unsure, kept", every node has a reason,
// every excluded node has its table count, tables are classified in one batch per schema, and past the budget the result is labelled partial.
// Written by the d2 planner; the d2 builder may not edit this file.
const test = require('node:test');
const assert = require('node:assert/strict');
const S = require('./support/serverApp');

test.after(() => S.stopServer());

const load = () => {
  try { return require('../lib/scopeClassify'); } catch (err) { assert.fail(`lib/scopeClassify.js is missing or broken: ${err.message}`); return null; }
};

const CATALOGS = [
  { catalog_name: 'main', comment: 'Core business data' },
  { catalog_name: 'sandbox', comment: 'Scratch copies' },
  { catalog_name: 'sys_ops', comment: 'Platform logs' },
  { catalog_name: 'misc', comment: '' },
];
const SCHEMAS = {
  main: ['sales', 'audit', 'stuff'], sandbox: ['dev1'], sys_ops: ['s1'], misc: ['x'],
};
const TABLES = {
  main: { sales: ['orders', 'order_copy', 'job_log', 'mystery'], audit: ['a1', 'a2'], stuff: ['thing'] },
  sandbox: { dev1: ['d1', 'd2', 'd3', 'd4'] },
  sys_ops: { s1: ['l1', 'l2', 'l3'] },
  misc: { x: ['m1'] },
};
const CATALOG_VERDICT = { main: 'p|b', sandbox: 'd|b', sys_ops: 'p|t', misc: '?|?' };
const SCHEMA_VERDICT = { sales: 'b', audit: 't', stuff: '?', x: '?' };
const TABLE_VERDICT = { orders: 'p|t', order_copy: 'd|t', job_log: 'p|x', thing: 'p|m', m1: 'p|r' }; // mystery has no row: unsure

function rowsFor(sql) {
  if (/information_schema\.catalogs/i.test(sql)) return CATALOGS;
  const cat = (/`?(\w+)`?\.information_schema\.(schemata|tables)/i.exec(sql) || [])[1];
  if (/information_schema\.schemata/i.test(sql)) return (SCHEMAS[cat] || []).map((s) => ({ catalog_name: cat, schema_name: s, comment: '' }));
  if (/information_schema\.tables/i.test(sql)) {
    return Object.entries(TABLES[cat] || {}).flatMap(([s, names]) => names.map((n) => ({ table_catalog: cat, table_schema: s, table_name: n, table_type: 'MANAGED', comment: '' })));
  }
  return [];
}

// The model answers from the numbered lines of the prompt: "N. name ..." with a verdict looked up by name.
function answer(prompt) {
  const lines = [...String(prompt).matchAll(/^(\d+)\. (?:\S+\.)*([A-Za-z0-9_]+)/gm)];
  const table = /TABLES:/.test(prompt);
  const pick = (name) => (/CATALOGS:/.test(prompt) ? CATALOG_VERDICT[name] : table ? TABLE_VERDICT[name] : SCHEMA_VERDICT[name]);
  return lines.map(([, n, name]) => (pick(name) ? `${n}|${pick(name)}` : '')).filter(Boolean).join('\n');
}

function world({ clockStep = 0, fail = false } = {}) {
  const w = { sql: [], asks: [], t: 0 };
  w.deps = {
    query: async (sql) => { w.sql.push(sql); return rowsFor(sql); },
    ask: async (prompt) => { w.asks.push(prompt); w.t += clockStep; if (fail) throw new Error('model down'); return answer(prompt); },
    now: () => w.t,
  };
  return w;
}
const walk = (nodes, fn) => nodes.forEach((n) => { fn(n); walk(n.children || [], fn); });
const find = (nodes, fqn) => { let hit = null; walk(nodes, (n) => { if (n.fqn === fqn) hit = n; }); return hit; };

test('RC11K3-K09-02: the schema prompt says a generic name (hub, default) is business unless it says platform, and shows each table count', async () => {
  const { classifyScope } = load();
  const w = world();
  await classifyScope(w.deps, { warehouseId: 'wh', budgetMs: 90000 });
  const prompt = w.asks.find((p) => /SCHEMAS of main:/.test(p));
  assert.match(prompt, /^\d+\. sales .*4 tables/m, 'the model sees how many tables a schema holds');
  assert.match(prompt, /generic name.*says nothing.*answer b unless/s);
});

test('T-587-UI-04: three levels, a reason on every node, a table count on every excluded node, unsure kept (must-fail on the base)', async () => {
  const { classifyScope } = load();
  const w = world();
  const out = await classifyScope(w.deps, { warehouseId: 'wh', budgetMs: 90000 });
  assert.equal(out.partial, false);
  walk(out.catalogs, (n) => {
    assert.ok(typeof n.reason === 'string' && n.reason.length > 0, `node ${n.fqn} has a reason`);
    assert.equal(typeof n.in, 'boolean', `node ${n.fqn} is in or out`);
    if (!n.in) assert.equal(typeof n.tables, 'number', `excluded node ${n.fqn} shows its table count`);
  });
  const by = (f) => find(out.catalogs, f);
  assert.equal(by('main').in, true);
  assert.equal(by('main').tables, 7);
  assert.equal(by('sandbox').in, false);
  assert.equal(by('sandbox').tables, 4);
  assert.equal(by('sys_ops').in, false);
  assert.equal(by('sys_ops').tables, 3);
  assert.equal(by('misc').in, true, 'an unsure catalog is kept');
  assert.equal(by('misc').reason, 'unsure, kept');
  assert.equal(by('misc').unsure, true);
  assert.equal(by('main.sales').in, true);
  assert.equal(by('main.audit').in, false);
  assert.equal(by('main.audit').tables, 2);
  assert.equal(by('main.stuff').in, true, 'an unsure schema is kept');
  assert.equal(by('main.stuff').reason, 'unsure, kept');
  assert.equal(by('main.sales.orders').in, true);
  assert.equal(by('main.sales.order_copy').in, false);
  assert.equal(by('main.sales.job_log').in, false);
  assert.equal(by('main.sales.mystery').in, true, 'a table the model gave no verdict for is kept');
  assert.equal(by('main.sales.mystery').reason, 'unsure, kept');
  assert.equal(by('main.sales').level, 'schema');
  assert.equal(by('main.sales.orders').level, 'table');
});

test('RC5-DIS-04: Inspire\'s own _inspire_* result schemas are not in the tree; the _inspire database stays', async () => {
  const { classifyScope } = load();
  const w = world();
  const query = w.deps.query;
  w.deps.query = async (sql) => {
    const rows = await query(sql);
    if (/information_schema\.schemata/i.test(sql) && /`main`/.test(sql)) return [...rows, ...['_inspire_acme_churn', '_inspire'].map((s) => ({ catalog_name: 'main', schema_name: s, comment: '' }))];
    if (/information_schema\.tables/i.test(sql) && /`main`/.test(sql)) return [...rows, { table_catalog: 'main', table_schema: '_inspire_acme_churn', table_name: 'r1', table_type: 'MANAGED', comment: '' }];
    return rows;
  };
  const out = await classifyScope(w.deps, { warehouseId: 'wh', budgetMs: 90000 });
  assert.equal(find(out.catalogs, 'main._inspire_acme_churn'), null);
  assert.ok(find(out.catalogs, 'main._inspire'), 'the Inspire database itself is not a result schema');
  assert.equal(find(out.catalogs, 'main').tables, 7);
});

test('T-587-UI-04: names and comments only, and one packed model call per 300 tables (must-fail on the base)', async () => {
  const { classifyScope } = load();
  const w = world();
  await classifyScope(w.deps, { warehouseId: 'wh', budgetMs: 90000 });
  assert.ok(w.sql.length > 0);
  for (const sql of w.sql) {
    assert.match(sql, /information_schema/i, `only information_schema is read: ${sql.slice(0, 100)}`);
    assert.doesNotMatch(sql, /information_schema\.columns/i, 'no column list is read');
  }
  const tableAsks = w.asks.filter((p) => /TABLES:/.test(p));
  assert.equal(tableAsks.length, 1, 'main.sales, main.stuff and misc.x share one batch (c24: batches pack schemas up to 300 tables)');
  assert.ok(w.asks.every((p) => !/dev1|\bd1\b|\ba1\b|\bl1\b/.test(p)), 'tables under an excluded catalog or schema are not sent');
});

test('T-587-UI-04: past the budget the result is labelled partial and the rest is kept, labelled not classified (must-fail on the base)', async () => {
  const { classifyScope } = load();
  const w = world({ clockStep: 60000 });
  const out = await classifyScope(w.deps, { warehouseId: 'wh', budgetMs: 90000 });
  assert.equal(out.partial, true);
  assert.equal(typeof out.partial_note, 'string');
  assert.equal(w.asks.length, 2, 'catalogs, then the schemas of one catalog; no call starts after the budget');
  const pending = [];
  walk(out.catalogs, (n) => { if (n.pending) pending.push(n); });
  assert.ok(pending.length > 0, 'unclassified nodes are labelled pending');
  for (const n of pending) {
    assert.equal(n.in, true, `a pending node is kept: ${n.fqn}`);
    assert.equal(n.reason, "Sorting…");
  }
});

test('T-587-UI-04: a model failure never throws; every node is kept as unsure (must-fail on the base)', async () => {
  const { classifyScope } = load();
  const w = world({ fail: true });
  const out = await classifyScope(w.deps, { warehouseId: 'wh', budgetMs: 90000 });
  assert.equal(out.catalogs.length, 4);
  for (const c of out.catalogs) { assert.equal(c.in, true); assert.equal(c.reason, 'unsure, kept'); }
});

test('T-587-UI-04: POST /api/inspire/scope/classify answers the tree and reads information_schema only (must-fail on the base)', async () => {
  S.reset();
  S.state.sqlHook = (sql) => {
    if (!/information_schema/i.test(sql)) return null;
    const rows = rowsFor(sql);
    const cols = rows.length ? Object.keys(rows[0]) : ['catalog_name'];
    return S.sqlResult(cols, rows.map((r) => cols.map((c) => r[c])));
  };
  S.state.modelReply = (body) => answer((body.messages || []).map((m) => (typeof m.content === 'string' ? m.content : '')).join('\n'));
  const got = await S.request('POST', '/api/inspire/scope/classify', { person: 'l@example.com', body: { warehouse_id: S.APP_WAREHOUSE } });
  assert.equal(got.status, 200, got.text);
  assert.deepEqual(got.data.catalogs.map((c) => c.name), ['main', 'misc', 'sandbox', 'sys_ops'].sort((a, b) => CATALOGS.findIndex((c) => c.catalog_name === a) - CATALOGS.findIndex((c) => c.catalog_name === b)));
  assert.equal(find(got.data.catalogs, 'main.sales.job_log').in, false);
  assert.equal(got.data.partial, false);
  const none = await S.request('POST', '/api/inspire/scope/classify', { person: 'l@example.com', body: {} });
  assert.equal(none.status, 400, none.text);
});

test('RC1-W2-05 / T-LBL-02: a catalog the user ticked is never put out as dev, test or sandbox; its business tables stay in (must-fail on the base)', async () => {
  const { classifyScope } = load();
  TABLE_VERDICT.d2 = 'p|t';
  try {
    const w = world();
    const out = await classifyScope(w.deps, { catalogs: ['main', 'sandbox'], budgetMs: 90000 });
    const sandbox = find(out.catalogs, 'sandbox');
    assert.equal(sandbox.in, true, 'a ticked catalog the model calls dev is kept: the user picked it');
    assert.notEqual(sandbox.reason, 'Dev, test or sandbox catalog');
    assert.equal(find(out.catalogs, 'sandbox.dev1.d2').in, true, 'a business table of a ticked catalog is in');
    assert.equal(find(out.catalogs, 'main').in, true);
    const unpicked = await classifyScope(world().deps, { budgetMs: 90000 });
    assert.equal(find(unpicked.catalogs, 'sandbox').in, false, 'with no ticked catalogs a dev catalog stays out');
  } finally { delete TABLE_VERDICT.d2; }
});

// REQ-602 / T-602-01 (c19_602): the Classify wait fills a real bar. classifyScope reports { done, total } as its work finishes (done never
// goes back, ends equal to total), and POST /api/inspire/scope/classify with a progress_id makes that count readable by the same person
// at GET /api/inspire/labels/progress?session_id=<progress_id> (the launch labelling counter), ending done of total, state done.
test('T-602-01: classifyScope reports done of total as it works, ending at total (fails on 0b97ccde9)', async () => {
  const { classifyScope } = load();
  const w = world();
  const seen = [];
  await classifyScope(w.deps, { budgetMs: 90000, onProgress: (p) => seen.push({ ...p }) });
  assert.ok(seen.length >= 2, `the count moves at least twice (got ${seen.length})`);
  const last = seen[seen.length - 1];
  assert.ok(last.total > 0, 'a total is known');
  assert.equal(last.done, last.total, 'it ends done of total');
  for (let i = 1; i < seen.length; i += 1) assert.ok(seen[i].done >= seen[i - 1].done, 'done never goes back');
  assert.ok(seen.some((p) => p.done > 0 && p.done < last.total), 'an in-between count is reported while it works');
});

test('T-602-01: POST classify with a progress_id leaves done of total readable at GET /api/inspire/labels/progress (fails on 0b97ccde9)', async () => {
  S.reset();
  S.state.sqlHook = (sql) => {
    if (!/information_schema/i.test(sql)) return null;
    const rows = rowsFor(sql);
    const cols = rows.length ? Object.keys(rows[0]) : ['catalog_name'];
    return S.sqlResult(cols, rows.map((r) => cols.map((c) => r[c])));
  };
  S.state.modelReply = (body) => answer((body.messages || []).map((m) => (typeof m.content === 'string' ? m.content : '')).join('\n'));
  const id = '6020000000000001';
  const got = await S.request('POST', '/api/inspire/scope/classify', { person: 'l@example.com', body: { warehouse_id: S.APP_WAREHOUSE, progress_id: id } });
  assert.equal(got.status, 200, got.text);
  const read = await S.request('GET', `/api/inspire/labels/progress?session_id=${id}`, { person: 'l@example.com' });
  assert.equal(read.status, 200, read.text);
  assert.ok(read.data.total > 0, `a total is known: ${read.text}`);
  assert.equal(read.data.done, read.data.total, read.text);
  assert.equal(read.data.state, 'done', read.text);
  const other = await S.request('GET', `/api/inspire/labels/progress?session_id=${id}`, { person: 'someone@example.com' });
  assert.equal(other.data.total, 0, 'another person reads 0 of 0');
});

// RC11-B2-01 root cause: with picks (Let me choose) the model sees only the picked tables, never the rest of the catalog.
test('RC11-B2-01: picks (a table, a schema) classify and return only those tables with the picked counts', async () => {
  const { classifyScope } = load();
  const w = world();
  const out = await classifyScope(w.deps, { catalogs: ['main'], picks: ['main.sales.orders', 'main.stuff'] });
  const main = find(out.catalogs, 'main');
  assert.deepEqual(main.children.map((s) => s.fqn).sort(), ['main.sales', 'main.stuff'], 'a schema with no pick is not returned');
  assert.deepEqual(find(out.catalogs, 'main.sales').children.map((t) => t.fqn), ['main.sales.orders']);
  assert.equal(find(out.catalogs, 'main.sales').tables, 1);
  assert.equal(main.tables, 2, 'the catalog counts the picked tables only');
  assert.ok(w.asks.every((p) => !/order_copy|job_log|mystery|\ba1\b|\ba2\b/.test(p)), 'the model sees no unpicked table');
});

// c24 T-A1b-03-01 (RC11D-A1b-03): 3,000 tables in 300 schemas must not leave tables unclassified at the 90 s budget.
// The fake clock is serial (one tick per call); the real pool runs 4 calls at once, so 1250 ms per tick stands for a ~5 s model call.
test('T-A1b-03-01: 3,000 tables in 300 schemas classify inside the 90 s budget, none left not classified', async () => {
  const { classifyScope } = load();
  const w = { asks: [], t: 0 };
  const schemas = (cat) => Array.from({ length: 10 }, (_, i) => `${cat}_s${i}`);
  const cats = Array.from({ length: 30 }, (_, i) => `c${i}`);
  w.deps = {
    query: async (sql) => {
      if (/information_schema\.catalogs/i.test(sql)) return cats.map((c) => ({ catalog_name: c, comment: '' }));
      const cat = (/`(\w+)`\.information_schema\.(schemata|tables)/i.exec(sql) || [])[1];
      if (/\.schemata/i.test(sql)) return schemas(cat).map((s) => ({ catalog_name: cat, schema_name: s, comment: '' }));
      if (/\.tables/i.test(sql)) return schemas(cat).flatMap((s) => Array.from({ length: 10 }, (_, k) => ({ table_catalog: cat, table_schema: s, table_name: `t${k}`, table_type: 'MANAGED', comment: '' })));
      return [];
    },
    ask: async (prompt) => {
      w.asks.push(prompt); w.t += 1250;
      const lines = [...String(prompt).matchAll(/^(\d+)\. /gm)];
      if (/CATALOGS:/.test(prompt)) return lines.map(([, n]) => `${n}|p|b`).join('\n');
      if (/SCHEMAS of/.test(prompt)) return lines.map(([, n]) => `${n}|b`).join('\n');
      return lines.map(([, n]) => `${n}|p|m`).join('\n');
    },
    now: () => w.t,
  };
  const out = await classifyScope(w.deps, { budgetMs: 90000 });
  const pending = [];
  walk(out.catalogs, (n) => { if (n.pending) pending.push(n); });
  assert.equal(pending.length, 0, 'no node is left not classified yet');
  assert.equal(out.partial, false);
  assert.ok(w.asks.filter((p) => /TABLES:/.test(p)).length <= Math.ceil(3000 / 300) + 1, 'table calls are about tables / batch size');
});

// c28 RC11K3-K00-01/02: one request must end inside the Apps proxy limit (~60 s) even when the model is slow, and the batches that finished keep their labels.
test('RC11K3-K00-01: the default budget is under the 60 s proxy limit; a hung model call ends at the budget with a partial result and the finished batches kept', async () => {
  const { classifyScope } = load();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const names = Array.from({ length: 600 }, (_, i) => `t${i}`);
  let tableCalls = 0;
  const deps = {
    query: async (sql) => {
      if (/information_schema\.catalogs/i.test(sql)) return [{ catalog_name: 'main', comment: '' }];
      if (/\.schemata/i.test(sql)) return [{ catalog_name: 'main', schema_name: 'a', comment: '' }, { catalog_name: 'main', schema_name: 'b', comment: '' }];
      if (/\.tables/i.test(sql)) return names.map((n, i) => ({ table_catalog: 'main', table_schema: i < 300 ? 'a' : 'b', table_name: n, table_type: 'MANAGED', comment: '' }));
      return [];
    },
    ask: async (prompt) => {
      const lines = [...String(prompt).matchAll(/^(\d+)\. /gm)];
      if (/TABLES:/.test(prompt)) { tableCalls += 1; if (tableCalls > 1) await sleep(5000); return lines.map(([, n]) => `${n}|p|m`).join('\n'); }
      if (/CATALOGS:/.test(prompt)) return lines.map(([, n]) => `${n}|p|b`).join('\n');
      return lines.map(([, n]) => `${n}|b`).join('\n');
    },
    now: Date.now,
  };
  const t0 = Date.now();
  const out = await classifyScope(deps, { budgetMs: 600 });
  assert.ok(Date.now() - t0 < 2500, `returned at the budget, not after the hung call (${Date.now() - t0} ms)`);
  assert.equal(out.partial, true);
  const tables = [];
  walk(out.catalogs, (n) => { if (n.level === 'table') tables.push(n); });
  assert.equal(tables.filter((t) => !t.pending).length, 300, 'the finished batch keeps its labels');
  assert.equal(tables.filter((t) => t.pending && t.in).length, 300, 'the hung batch is kept, labelled not classified');
  assert.doesNotMatch(out.partial_note, /budget/i);
  const src = require('node:fs').readFileSync(require.resolve('../lib/scopeClassify'), 'utf8');
  assert.match(src, /REQUEST_CAP_MS = (\d+)/);
  assert.ok(Number(/REQUEST_CAP_MS = (\d+)/.exec(src)[1]) <= 50000, 'default budget leaves room under the proxy limit');
});

// unt26fix: the call cut by the budget timer is late even when the clock still reads just under the budget (a timer can fire a
// millisecond before Date.now() reaches it, which made RC11K3-K00-01 flaky): its batch stays pending and the result is partial, never "unsure".
test('RC11K3-K00-01b: a model call cut by the budget timer is late, not failed, even when the clock has not reached the budget yet', async () => {
  const { classifyScope } = load();
  const names = Array.from({ length: 600 }, (_, i) => `t${i}`);
  let tableCalls = 0;
  const t0 = Date.now();
  const deps = {
    query: async (sql) => {
      if (/information_schema\.catalogs/i.test(sql)) return [{ catalog_name: 'main', comment: '' }];
      if (/\.schemata/i.test(sql)) return [{ catalog_name: 'main', schema_name: 'a', comment: '' }, { catalog_name: 'main', schema_name: 'b', comment: '' }];
      if (/\.tables/i.test(sql)) return names.map((n, i) => ({ table_catalog: 'main', table_schema: i < 300 ? 'a' : 'b', table_name: n, table_type: 'MANAGED', comment: '' }));
      return [];
    },
    ask: async (prompt) => {
      const lines = [...String(prompt).matchAll(/^(\d+)\. /gm)];
      if (/TABLES:/.test(prompt)) { tableCalls += 1; if (tableCalls > 1) return new Promise(() => {}); return lines.map(([, n]) => `${n}|p|m`).join('\n'); }
      if (/CATALOGS:/.test(prompt)) return lines.map(([, n]) => `${n}|p|b`).join('\n');
      return lines.map(([, n]) => `${n}|b`).join('\n');
    },
    now: () => t0, // a clock that has not moved when the budget timer fires
  };
  const out = await classifyScope(deps, { budgetMs: 200 });
  const tables = [];
  walk(out.catalogs, (n) => { if (n.level === 'table') tables.push(n); });
  assert.equal(out.partial, true, 'the cut call leaves a rest to sort');
  assert.equal(tables.filter((t) => !t.pending).length, 300, 'the finished batch keeps its labels');
  assert.equal(tables.filter((t) => t.pending && t.in).length, 300, 'the cut batch is pending, not unsure');
});

// c29 RC11K5-K00-01 / RC11K3-K00-02: a catalog whose read outruns the read share is kept pending (resumable), not silently unread; a follow-up
// call with picks reads only the picked catalog (with more of the budget) and finishes it, so the person ends with a full split.
test('RC11K5-K00-01: a slow catalog read leaves that catalog pending with the rest classified; a follow-up with picks finishes it and reads nothing else', async () => {
  const { classifyScope } = load();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const reads = [];
  const deps = {
    query: async (sql) => {
      if (/information_schema\.catalogs/i.test(sql)) return [{ catalog_name: 'big', comment: '' }, { catalog_name: 'small', comment: '' }];
      const cat = (/`(\w+)`\.information_schema\.(schemata|tables)/i.exec(sql) || [])[1];
      if (cat) reads.push(`${cat}:${/schemata/.test(sql) ? 's' : 't'}`);
      if (/\.schemata/i.test(sql)) return [{ catalog_name: cat, schema_name: 'a', comment: '' }];
      if (/\.tables/i.test(sql)) {
        if (cat === 'big') await sleep(500);
        return [{ table_catalog: cat, table_schema: 'a', table_name: 'x', table_type: 'MANAGED', comment: '' }, { table_catalog: cat, table_schema: 'a', table_name: 'job_log', table_type: 'MANAGED', comment: '' }];
      }
      return [];
    },
    ask: async (prompt) => {
      const lines = [...String(prompt).matchAll(/^(\d+)\. (?:\S+\.)*([A-Za-z0-9_]+)/gm)];
      if (/CATALOGS:/.test(prompt)) return lines.map(([, n]) => `${n}|p|b`).join('\n');
      if (/SCHEMAS of/.test(prompt)) return lines.map(([, n]) => `${n}|b`).join('\n');
      return lines.map(([, n, name]) => `${n}|p|${name === 'job_log' ? 'x' : 'm'}`).join('\n');
    },
    now: Date.now,
  };
  const first = await classifyScope(deps, { budgetMs: 1000 });
  assert.equal(first.partial, true);
  assert.equal(find(first.catalogs, 'big').pending, true, 'the unread catalog is pending, so the wizard can ask for it again');
  assert.equal(find(first.catalogs, 'small.a.job_log').in, false, 'the readable catalog is classified in the first call');
  reads.length = 0;
  const rest = await classifyScope(deps, { budgetMs: 1000, picks: ['big'] });
  assert.equal(rest.partial, false);
  assert.equal(find(rest.catalogs, 'big').pending, undefined);
  assert.equal(find(rest.catalogs, 'big.a.job_log').in, false, 'the follow-up classified the rest');
  assert.deepEqual(reads.filter((r) => r.startsWith('small')), [], 'the follow-up reads only the picked catalog');
});

// A large metastore: the first call classifies the biggest schemas first and leaves a resumable rest; calling again with the rest finishes it.
test('RC11K5-K00-01: 12,000 tables in 400 schemas with a slow model: the first call classifies some and leaves a rest, the follow-ups on the rest finish it', async () => {
  const { classifyScope } = load();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const schemas = Array.from({ length: 400 }, (_, i) => `s${i}`);
  const deps = {
    query: async (sql) => {
      if (/information_schema\.catalogs/i.test(sql)) return [{ catalog_name: 'main', comment: '' }];
      if (/\.schemata/i.test(sql)) return schemas.map((s) => ({ catalog_name: 'main', schema_name: s, comment: '' }));
      if (/\.tables/i.test(sql)) return schemas.flatMap((s, i) => Array.from({ length: i < 100 ? 60 : 20 }, (_, k) => ({ table_catalog: 'main', table_schema: s, table_name: `t${k}`, table_type: 'MANAGED', comment: '' })));
      return [];
    },
    ask: async (prompt) => {
      const lines = [...String(prompt).matchAll(/^(\d+)\. /gm)];
      if (/TABLES:/.test(prompt)) await sleep(400);
      if (/CATALOGS:/.test(prompt)) return lines.map(([, n]) => `${n}|p|b`).join('\n');
      if (/SCHEMAS of/.test(prompt)) return lines.map(([, n]) => `${n}|b`).join('\n');
      return lines.map(([, n]) => `${n}|p|m`).join('\n');
    },
    now: Date.now,
  };
  const pendingOf = (out) => { const p = []; walk(out.catalogs, (n) => { if (n.pending && n.level === 'table') p.push(n.fqn); }); return p; };
  const first = await classifyScope(deps, { budgetMs: 1200 });
  const left = pendingOf(first);
  assert.equal(first.partial, true);
  assert.ok(left.length > 0 && left.length < 12000, `some tables are classified in the first call (${left.length} of 12000 left)`);
  const biggest = [];
  walk(first.catalogs, (n) => { if (n.level === 'table' && !n.pending) biggest.push(n.fqn.split('.')[1]); });
  assert.ok(biggest.every((s) => Number(s.slice(1)) < 100), 'the biggest schemas are classified first');
  const rest = await classifyScope(deps, { budgetMs: 60000, picks: left });
  assert.equal(rest.partial, false);
  assert.equal(pendingOf(rest).length, 0);
});

// RC11KF-K01-02 / RC11KF-K00-02: 200 catalogs, 12,000 tables, slow reads. Every response ends inside the budget (the proxy cuts at ~60 s) and
// the follow-up calls the wizard already makes finish all tables; the first call's catalog reads are parallel so it needs one follow-up at most.
test('RC11KF-K01-02: 12,000 tables in 200 catalogs with slow reads: every call returns inside the budget and repeated calls classify all', async () => {
  const { classifyScope } = load();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const cats = Array.from({ length: 200 }, (_, i) => `c${i}`);
  let slowCounts = true;
  const deps = {
    query: async (sql) => {
      if (/GROUP BY/i.test(sql)) { if (slowCounts) await sleep(5000); return /schemata/.test(sql) ? cats.map((c) => ({ catalog_name: c, n: 1 })) : cats.map((c) => ({ table_catalog: c, n: 60 })); }
      if (/information_schema\.catalogs/i.test(sql)) return cats.map((c) => ({ catalog_name: c, comment: '' }));
      const cat = (/`(\w+)`\.information_schema\.(schemata|tables)/i.exec(sql) || [])[1];
      await sleep(50);
      if (/\.schemata/i.test(sql)) return [{ catalog_name: cat, schema_name: 'a', comment: '' }];
      return Array.from({ length: 60 }, (_, k) => ({ table_catalog: cat, table_schema: 'a', table_name: `t${k}`, table_type: 'MANAGED', comment: '' }));
    },
    ask: async (prompt) => {
      const lines = [...String(prompt).matchAll(/^(\d+)\. /gm)];
      if (/CATALOGS:/.test(prompt)) return lines.map(([, n]) => `${n}|p|b`).join('\n');
      if (/SCHEMAS of/.test(prompt)) return lines.map(([, n]) => `${n}|b`).join('\n');
      return lines.map(([, n]) => `${n}|p|m`).join('\n');
    },
    now: Date.now,
  };
  const budgetMs = 4000;
  const t0 = Date.now();
  await assert.rejects(classifyScope(deps, { budgetMs }), /budget/);
  assert.ok(Date.now() - t0 < budgetMs + 500, `a hung first read ends at the budget (${Date.now() - t0} ms)`);
  slowCounts = false;
  const pendingOf = (out) => { const p = []; walk(out.catalogs, (n) => { if (n.pending && n.level === 'catalog') p.push(n.fqn); }); return p; };
  let cur = null;
  let calls = 0;
  for (; calls < 4; calls += 1) {
    const t1 = Date.now();
    const out = await classifyScope(deps, { budgetMs, ...(cur ? { picks: pendingOf(cur) } : {}) });
    assert.ok(Date.now() - t1 < budgetMs + 500, `call ${calls + 1} returned inside the budget (${Date.now() - t1} ms)`);
    if (cur) { const fresh = new Map(); walk(out.catalogs, (n) => fresh.set(n.fqn, n)); cur = { catalogs: cur.catalogs.map((n) => (n.pending && fresh.has(n.fqn) ? fresh.get(n.fqn) : n)) }; } else cur = out;
    if (!pendingOf(cur).length) break;
  }
  assert.equal(pendingOf(cur).length, 0, 'all catalogs classified');
  assert.ok(calls <= 1, `the first call plus at most one follow-up (${calls + 1} calls)`);
  let tables = 0;
  walk(cur.catalogs, (n) => { if (n.level === 'table' && !n.pending) tables += 1; });
  assert.equal(tables, 12000);
});

// c46 scale: 5,000 tables in 60 schemas. The follow-up calls the wizard makes on pending tables spend their whole budget on table batches:
// the catalog and schema (parents of the picks, already sorted) are not asked again, so each call sorts more and the loop ends in fewer calls.
test('c46-SCALE-01: 5,000 tables in 60 schemas: follow-ups on pending tables ask no catalog or schema prompt and finish in few calls', async () => {
  const { classifyScope } = load();
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const schemas = Array.from({ length: 60 }, (_, i) => `s${i}`);
  let parentAsks = 0;
  let inFollow = false;
  const deps = {
    query: async (sql) => {
      if (/information_schema\.catalogs/i.test(sql)) return [{ catalog_name: 'main', comment: '' }];
      if (/\.schemata/i.test(sql)) return schemas.map((s) => ({ catalog_name: 'main', schema_name: s, comment: '' }));
      if (/\.tables/i.test(sql)) return schemas.flatMap((s, i) => Array.from({ length: i < 20 ? 100 : 75 }, (_, k) => ({ table_catalog: 'main', table_schema: s, table_name: `t${k}`, table_type: 'MANAGED', comment: '' })));
      return [];
    },
    ask: async (prompt) => {
      const lines = [...String(prompt).matchAll(/^(\d+)\. /gm)];
      await sleep(/TABLES:/.test(prompt) ? 400 : 300);
      if (/CATALOGS:/.test(prompt)) { if (inFollow) parentAsks += 1; return lines.map(([, n]) => `${n}|p|b`).join('\n'); }
      if (/SCHEMAS of/.test(prompt)) { if (inFollow) parentAsks += 1; return lines.map(([, n]) => `${n}|b`).join('\n'); }
      return lines.map(([, n]) => `${n}|p|m`).join('\n');
    },
    now: Date.now,
  };
  const pendingOf = (out) => { const p = []; const go = (list) => (list || []).forEach((n) => { if (n.pending) p.push(n.fqn); else go(n.children); }); go(out.catalogs); return p; };
  let cur = await classifyScope(deps, { budgetMs: 1000, chosen: true, picks: schemas.map((s) => `main.${s}`) });
  let calls = 0;
  inFollow = true;
  while (pendingOf(cur).length && calls < 40) {
    calls += 1;
    const out = await classifyScope(deps, { budgetMs: 1000, chosen: true, picks: pendingOf(cur) });
    const fresh = new Map();
    const index = (list) => (list || []).forEach((n) => { fresh.set(n.fqn, n); index(n.children); });
    index(out.catalogs);
    const swap = (list) => (list || []).map((n) => (n.pending && fresh.has(n.fqn) ? fresh.get(n.fqn) : { ...n, children: swap(n.children) }));
    cur = { catalogs: swap(cur.catalogs) };
  }
  assert.equal(pendingOf(cur).length, 0, 'all 5,000 tables sorted');
  assert.equal(parentAsks, 0, 'no catalog or schema prompt in a follow-up on tables');
  assert.ok(calls <= 4, `${calls} follow-up calls`);
});

// C65-CLS5K (REQ-793): live, 100 picked schemas of 50 tables (5,000) took three classify requests (45 s, 45 s, 37 s) before Classify's Next unlocked,
// because the table calls ran 4 at a time: a 300-table model call takes about 18 s, so a 45 s request finished 8 of the 17 calls (2,400 tables) and
// cut the rest. Here time runs 10x faster (a 4.5 s request, a model call of 20 ms + 6 ms per item, so 300 tables take 1.82 s). The first request now
// sorts every table, so Next waits for one request, not three.
test('C65-CLS5K: 5,000 picked tables in 100 schemas are all sorted in the first classify request at the live model pace', async () => {
  const { classifyScope } = load();
  const schemas = Array.from({ length: 100 }, (_, i) => `s${String(i).padStart(3, '0')}`);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  let peak = 0;
  let live = 0;
  const deps = {
    query: async (sql) => {
      if (/information_schema\.catalogs/i.test(sql)) return [{ catalog_name: 'c', comment: '' }];
      if (/\.schemata/i.test(sql)) return schemas.map((s) => ({ catalog_name: 'c', schema_name: s, comment: '' }));
      if (/\.tables/i.test(sql)) return schemas.flatMap((s) => Array.from({ length: 50 }, (_, k) => ({ table_catalog: 'c', table_schema: s, table_name: `t${k}`, table_type: 'MANAGED', comment: '' })));
      return [];
    },
    ask: async (prompt) => {
      const lines = [...String(prompt).matchAll(/^(\d+)\. /gm)];
      live += 1; peak = Math.max(peak, live);
      await sleep(20 + 6 * lines.length);
      live -= 1;
      if (/CATALOGS:/.test(prompt)) return lines.map(([, n]) => `${n}|p|b`).join('\n');
      if (/SCHEMAS of/.test(prompt)) return lines.map(([, n]) => `${n}|b`).join('\n');
      return lines.map(([, n]) => `${n}|p|m`).join('\n');
    },
    now: Date.now,
  };
  const out = await classifyScope(deps, { picks: schemas.map((s) => `c.${s}`), chosen: true, budgetMs: 4500 });
  let tables = 0;
  let pending = 0;
  walk(out.catalogs, (n) => { if (n.level === 'table') { tables += 1; if (n.pending) pending += 1; } });
  assert.equal(tables, 5000);
  assert.equal(pending, 0, `${pending} of 5,000 tables were left for a follow-up request (${peak} model calls at once)`);
  assert.equal(out.partial, false);
});

// C78-AUD03-W05-TECHTABLE: the model called two plain picked tables technical, "1 in, 2 out" left the wizard's Next disabled. A table the person ticked is theirs to keep.
test('C78-AUD03-W05-TECHTABLE: a table picked in Let me choose stays in when the model says technical; an unpicked one is still out (must-fail on the base)', async () => {
  const { classifyScope } = load();
  const w = world();
  const picks = ['main.sales.job_log', 'main.sales.orders'];
  const out = await classifyScope(w.deps, { catalogs: ['main'], picks, chosen: true });
  const log = find(out.catalogs, 'main.sales.job_log'); // TABLE_VERDICT job_log = p|x (technical)
  assert.equal(log.in, true, 'the picked technical table is in');
  assert.equal(log.reason, 'Picked by you');
  assert.equal(find(out.catalogs, 'main.sales.orders').in, true);
  const unchosen = await classifyScope(world().deps, { catalogs: ['main'], picks });
  assert.equal(find(unchosen.catalogs, 'main.sales.job_log').in, false, 'without Let me choose the model verdict still stands');
});
