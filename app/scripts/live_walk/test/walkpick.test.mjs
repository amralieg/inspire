import test from 'node:test'; import assert from 'node:assert/strict';
import { expectOn, closeBrowser } from './dryRun.mjs'; import { UC_SELECT, rowOfferingCalculate, pickReviewRow, expandSchema, tablesToTick, expansions, tickTables, failDump, waitNextEnabled, listedUc, valueButtonOfUc, openValueWizard } from '../walkpick.mjs';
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
test('REQ-435 listedUc keeps a listed use case and falls back to the first listed row when the named one left the list', async () => {
  assert.equal(await expectOn(spec((p) => listedUc(p, 'Basket size')), results), 'Basket size');
  assert.equal(await expectOn(spec((p) => listedUc(p, 'Recover Lapsed Customer Revenue')), results), 'Churn model');
});

// REQ-650-WALK: the named use case's own value button is pressed, not the first one on the page (the title click opened a drawer over the list).
const twoRows = '<div><div><input type="checkbox" aria-label="Select all"><div><input type="checkbox" aria-label="Select Churn model"><button id="a">Edit value</button></div><div><input type="checkbox" aria-label="Select Basket size"><button id="b">Calculate value</button></div></div></div>';
test('REQ-650-WALK must-fail: the page-wide first button is the other row', async () => {
  assert.equal(await expectOn(spec((p) => p.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().getAttribute('id')), twoRows), 'a');
});
test('REQ-650-WALK must-keep: valueButtonOfUc picks the named row button', async () => {
  assert.equal(await expectOn(spec((p) => valueButtonOfUc(p, 'Basket size').getAttribute('id')), twoRows), 'b');
  assert.equal(await expectOn(spec((p) => valueButtonOfUc(p, 'Churn model').getAttribute('id')), twoRows), 'a');
});

// REQ-1533 REQ-1541: the page holds a summary-strip "Calculate value" and a bulk "Calculate value for 2" that open no dialog, above the rows.
const wizardPage = (rowControl) => `<div><button id="strip" onclick="document.title='bulk'">Calculate value</button><button id="bulk" onclick="document.title='bulk'">Calculate value for 2</button>
<div data-use-case-row>${rowControl}</div></div><script>
const wiz = () => { const d = document.createElement('div'); d.setAttribute('role', 'dialog'); d.id = 'wizard'; document.body.append(d); };
window.openEdit = () => { const d = document.createElement('div'); d.setAttribute('role', 'dialog'); d.setAttribute('data-value-edit-panel', ''); d.innerHTML = '<button onclick="this.parentElement.remove(); wiz()">Recalculate</button>'; document.body.append(d); };
window.wiz = wiz;</script>`;
const calcRow = wizardPage('<button data-value-calculate onclick="wiz()">+ Calculate value at stake</button>');
const editRow = wizardPage('<button data-value-edit aria-label="Edit value" onclick="openEdit()">Edit</button>');
const opened = (html, open) => expectOn(spec(async (p) => { await open(p).catch(() => {}); return p.title().then(async (t) => `${t}|${await p.locator('#wizard').count()}`); }), html);
test('REQ-1533 must-fail: the page-wide first Calculate value button is the summary strip and opens no wizard', async () => {
  assert.equal(await opened(calcRow, (p) => p.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click({ timeout: 2000 })), 'bulk|0');
});
test('REQ-1533 must-keep: openValueWizard opens the wizard from the row control, not the strip or the bulk bar', async () => {
  assert.equal(await opened(calcRow, (p) => openValueWizard(p, p.locator('[data-use-case-row]'), 2000)), '|1');
});
test('REQ-1533 must-keep: a calculated row opens its Edit panel, then Recalculate opens the wizard', async () => {
  assert.equal(await opened(editRow, (p) => openValueWizard(p, p.locator('[data-use-case-row]'), 2000)), '|1');
});
