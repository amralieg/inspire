import test from 'node:test'; import assert from 'node:assert/strict';
import { expectOn, closeBrowser } from './dryRun.mjs'; import { UC_SELECT, rowOfferingCalculate, pickReviewRow, expandSchema, tablesToTick, expansions, tickTables, failDump, waitNextEnabled, GEN_DOCS, domainTileCount } from '../walkpick.mjs';
// Saved shape of the Data step (CatalogGrid rows: aria-label = full table name, none for an inaccessible row) and of the Results list (header "Select all" first).
const data = (rows) => `<table>${rows}</table>`;
const row = (n, ok) => `<tr><td>${ok ? `<label><input type="checkbox" aria-label="${n}"></label>` : ''}<span>${n}</span></td></tr>`;
const results = '<input type="checkbox" aria-label="Select all"><input type="checkbox" aria-label="Select Churn model"><input type="checkbox" aria-label="Select Basket size">';
const T = ['c.s.readable_orders', 'c.s.restricted_customers'];
const spec = (fn) => ({ expect: fn });
test.after(closeBrowser);
test('tablesToTick drops the unreadable table by full or short name', () => {
  assert.deepEqual(tablesToTick(T, 'restricted_customers'), ['c.s.readable_orders']);
  assert.deepEqual(tablesToTick(T, 'c.s.restricted_customers'), ['c.s.readable_orders']);
  assert.deepEqual(tablesToTick(T, ''), T);
});
test('must-keep: readable tables are ticked, the unreadable row has no checkbox', async () => {
  const html = data(row(T[0], true) + row(T[1], false));
  assert.equal(await expectOn(spec(async (p) => { await tickTables(p, T, 'restricted_customers'); return p.getByRole('checkbox', { name: T[0], exact: true }).isChecked(); }), html), true);
});
test('must-fail: ticking an unreadable table without --unreadable times out (the C87-W03-PICK failure)', async () => {
  const html = data(row(T[0], true) + row(T[1], false));
  await assert.rejects(expectOn(spec((p) => tickTables(p, T, '')), html));
});
test('must-fail: an unreadable table that shows a checkbox is reported', async () => {
  const html = data(row(T[0], true) + row(T[1], true));
  await assert.rejects(expectOn(spec((p) => tickTables(p, T, 'restricted_customers')), html), /unreadable table has a checkbox/);
});
test('UC_SELECT skips the Select all header; /^Select / counted it', async () => {
  assert.equal(await expectOn(spec((p) => p.getByRole('checkbox', { name: UC_SELECT }).count()), results), 2);
  assert.equal(await expectOn(spec((p) => p.getByRole('checkbox', { name: /^Select / }).count()), results), 3);
  assert.equal(await expectOn(spec((p) => p.getByRole('checkbox', { name: UC_SELECT }).first().getAttribute('aria-label')), results), 'Select Churn model');
});
// C93-W03-PICK-TIMEOUT: CatalogGrid rows carry data-grid-row/-state; a row the walk identity cannot read (state person) has no checkbox.
const grid = (n, st, ok) => `<tr data-grid-row="${n}" data-grid-state="${st}"><td>${ok ? `<label><input type="checkbox" aria-label="${n}"></label>` : ''}<span>${n.split('.').pop()}</span></td></tr>`;
test('must-fail: a table the walk identity cannot read is named with its row state, not a bare timeout', async () => {
  const html = data(grid(T[0], 'ok', true) + grid(T[1], 'person', false));
  await assert.rejects(expectOn(spec((p) => tickTables(p, T, '')), html), /table not pickable: c\.s\.restricted_customers state=person: the walk identity cannot read it/);
});
test('must-fail: a table the App cannot read says the App needs the grant', async () => {
  const html = data(grid(T[0], 'ok', true) + grid(T[1], 'app', false));
  await assert.rejects(expectOn(spec((p) => tickTables(p, T, '')), html), /state=app: the App cannot read it/);
});
test('must-fail: a table missing from the schema lists the rows that are there', async () => {
  await assert.rejects(expectOn(spec((p) => tickTables(p, T, '')), data(grid(T[0], 'ok', true))), /table not listed: c\.s\.restricted_customers .*rows under its schema: c\.s\.readable_orders\|ok/);
});
test('must-keep: a checkbox that appears after the schema loads is still ticked', async () => {
  const html = `${data('')}<script>setTimeout(() => { document.querySelector('table').innerHTML = '${grid(T[0], 'ok', true)}'; }, 300);</script>`;
  assert.equal(await expectOn(spec(async (p) => { await tickTables(p, [T[0]], ''); return p.getByRole('checkbox', { name: T[0], exact: true }).isChecked(); }), html), true);
});
test('failDump writes the error, grid rows, a DOM snapshot and a screenshot', async () => {
  const fs = await import('node:fs'); const os = await import('node:os'); const path = await import('node:path');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'faildump-')); const base = path.join(dir, 'fail_W03_data_desktop_light');
  await expectOn(spec((p) => failDump(p, base, 'locator.evaluate: Timeout 20000ms exceeded.', fs)), data(grid(T[1], 'person', false)));
  const txt = fs.readFileSync(`${base}.txt`, 'utf8');
  assert.match(txt, /^locator\.evaluate: Timeout 20000ms exceeded\.\n/);
  assert.match(txt, /GRID\|c\.s\.restricted_customers\|person\|\n/);
  assert.match(fs.readFileSync(`${base}.html`, 'utf8'), /data-grid-state="person"/);
  assert.ok(fs.statSync(`${base}.png`).size > 0);
  fs.rmSync(dir, { recursive: true });
});
test('C79-JOURNEY-RED must-fail: a Next that stays disabled fails in the limit and names the step (was a 10 min hang)', async () => {
  const html = '<p>Pick at least 2 tables</p><button disabled>Next</button>';
  await assert.rejects(expectOn(spec((p) => waitNextEnabled(p, p.getByRole('button', { name: 'Next' }), 'data', 300)), html), /Next stayed disabled on data for .*Pick at least 2 tables/);
});
test('C79-JOURNEY-RED must-keep: an enabled Next returns at once', async () => {
  assert.equal(await expectOn(spec(async (p) => { await waitNextEnabled(p, p.getByRole('button', { name: 'Next' }), 'data', 300); return true; }), '<button>Next</button>'), true);
});

test('REQ-669: expansions lists every distinct catalog and schema of --tables, not only the first table', () => {
  assert.deepEqual(expansions(['samples.nyctaxi.trips', 'samples.tpch.orders']), { cats: ['samples'], schemas: ['samples.nyctaxi', 'samples.tpch'] });
  assert.deepEqual(expansions(['a.s.t1', 'a.s.t2']), { cats: ['a'], schemas: ['a.s'] });
});

test('REQ-554 walk: the banner Calculate value link does not pick "all"; the row that offers it is picked', async () => {
  const html = '<div><button>Calculate value</button><div><input type="checkbox" aria-label="Select all"><div><input type="checkbox" aria-label="Select Churn model"><button>Edit value</button></div><div><input type="checkbox" aria-label="Select Basket size"><button>Calculate value</button></div></div></div>';
  assert.equal(await expectOn(spec((p) => rowOfferingCalculate(p)), html), 'Basket size');
});

test('REQ-554 walk: the banner Calculate value link alone does not make the picked row expect a Calculate value button', async () => {
  const html = '<div><button>Calculate value</button><div><input type="checkbox" aria-label="Select all"><div><input type="checkbox" aria-label="Select Churn model"><button>Edit value</button></div><div><input type="checkbox" aria-label="Select Basket size"><button>Edit value</button></div></div></div>';
  assert.deepEqual(await expectOn(spec((p) => pickReviewRow(p, ['Churn model', 'Basket size'])), html), { uc: 'Churn model', offersCalculate: false });
});
test('REQ-554 walk: a row that offers Calculate value is picked and flagged', async () => {
  const html = '<div><button>Calculate value</button><div><input type="checkbox" aria-label="Select all"><div><input type="checkbox" aria-label="Select Churn model"><button>Edit value</button></div><div><input type="checkbox" aria-label="Select Basket size"><button>Calculate value</button></div></div></div>';
  assert.deepEqual(await expectOn(spec((p) => pickReviewRow(p, ['Churn model', 'Basket size'])), html), { uc: 'Basket size', offersCalculate: true });
});

// REQ-1170: two schemas end in "fx" (fx and c98_wmvp2_fx); the Expand button must match the named schema only.
const schemaGrid = '<button aria-label="Expand cat.c98_wmvp2_fx">a</button><button aria-label="Expand cat.fx">b</button><button aria-label="Expand cat.fx_old">c</button>';
test('REQ-1170 must-fail: the old suffix pattern resolves to 2 buttons (strict mode violation)', async () => {
  assert.equal(await expectOn(spec((p) => p.getByRole('button', { name: /Expand .*fx$/ }).count()), schemaGrid), 2);
});
test('REQ-1170 must-keep: expandSchemaName picks exactly the named schema', async () => {
  assert.equal(await expectOn(spec((p) => expandSchema(p, 'fx').count()), schemaGrid), 1);
  assert.equal(await expectOn(spec((p) => expandSchema(p, 'fx').getAttribute('aria-label')), schemaGrid), 'Expand cat.fx');
});

// REQ-661/662/668 walker fixes.
const reDocs = '<button>Re-generate docs</button><button>Generate docs for 2</button><button>Re-generate docs for 1</button>';
test('REQ-661 must-fail: the old case-sensitive pattern misses Re-generate docs', async () => {
  assert.equal(await expectOn(spec((p) => p.getByRole('button', { name: /Generate docs/ }).count()), reDocs), 1);
});
test('REQ-661 must-keep: GEN_DOCS matches Generate and Re-generate docs', async () => {
  assert.equal(await expectOn(spec((p) => p.getByRole('button', { name: GEN_DOCS }).count()), reDocs), 3);
});
test('REQ-668: domainTileCount counts the sidebar tiles', async () => {
  assert.equal(await expectOn(spec((p) => domainTileCount(p)), '<div data-domain-tile="a"></div><div data-domain-tile="b"></div>'), 2);
});
test('REQ-662: pickInfographicOnly works on the single-mode dialog (no scope switch, Infographic unticked, three other kinds ticked)', async () => {
  const { pickInfographicOnly } = await import('../walkpick.mjs');
  const st = { pptx: true, pdf: true, xlsx: true, infographic: false }; const clicks = [];
  const loc = (sel) => { const m = sel.match(/data-doc-kind="(\w+)"/); const k = m && m[1]; return { count: async () => (k && k in st ? 1 : 0), getAttribute: async () => String(!!st[k]), click: async () => { if (!k) throw new Error('scope switch absent'); clicks.push(k); st[k] = !st[k]; } }; };
  await pickInfographicOnly({ locator: loc });
  assert.deepEqual(st, { pptx: false, pdf: false, xlsx: false, infographic: true });
});
