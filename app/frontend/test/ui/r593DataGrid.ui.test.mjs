// REQ-593 C3, W3-W6: the catalog grid. Find-for-me lists catalogs as Catalog | Access (Accessible or Request Access, no expand), with a
// "Find suitable for me" button that moves on with the accessible catalogs; "I'll choose myself" is the same grid as Object | Access, expanding
// catalog to schema to table, lazily, full dialog width. Rendered alone through the harness (open=wizStep).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);
// REQ-606 nav rule: click the choose button wherever it shows, press Next until the Data step shows, fill the business name wherever its field shows.
const toData = async (dialog) => {
  const data = dialog.locator('[data-wiz-step="data"]');
  const choose = dialog.locator('[data-wiz-kind="choose"]');
  for (let i = 0; i < 6 && !(await data.isVisible()); i++) {
    if (await choose.isVisible()) await choose.click();
    await dialog.getByRole('button', { name: /^Next$/ }).click();
  }
  if (await choose.isVisible() && (await choose.getAttribute('aria-pressed')) !== 'true') await choose.click();
  const name = dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division');
  if (await name.count()) await name.fill('Example Co');
};

const withDraft = (draft) => ({ init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, draft) });
const draftOf = async (page) => JSON.parse(await page.locator('output[aria-label="Wizard draft"]').innerText());
const asked = [];
const world = () => (app) => {
  app.get('/api/catalogs', (req, res) => { asked.push(String(req.query.include_unreadable || '')); res.json({ catalogs: [
    { name: 'alpha', readable: true, inspire_readable: true },
    { name: 'beta', readable: true, inspire_readable: true },
    { name: 'locked', readable: false, inspire_readable: false },
  ], truncated: false }); });
  app.get('/api/catalogs/:catalog/schemas', (req, res) => { asked.push(`schemas:${req.params.catalog}`); res.json({ schemas: [
    { name: 'sales', full_name: `${req.params.catalog}.sales`, readable: true, inspire_readable: true },
    { name: 'hr', full_name: `${req.params.catalog}.hr`, readable: false, inspire_readable: false },
  ] }); });
  app.get('/api/tables/:catalog/:schema', (req, res) => { asked.push(`tables:${req.params.catalog}.${req.params.schema}`); res.json({ tables: [
    { name: 'orders', full_name: `${req.params.catalog}.${req.params.schema}.orders`, readable: true },
  ], count: 1, metric_views: [] }); });
  app.post('/api/access-request', (req, res) => { asked.push(`request:${JSON.stringify(req.body.objects)}`); res.json({ results: req.body.objects.map((o) => ({ full_name: o.full_name, sent: true, destinations: ['owner@example.com'] })) }); });
};

test('REQ-593 W5 C3: find-for-me is a Catalog | Access grid; the locked catalog has Request Access and no checkbox, the button moves on with the accessible ones (must-fail on the base)', async () => {
  asked.length = 0;
  const ui = await openUi('wizStep', {}, '&step=find', { mount: world(), ...withDraft({ catalogs: [] }) });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="find"]');
    const grid = step.getByRole('table');
    await grid.waitFor({ timeout: 15000 });
    await step.getByRole('button', { name: /^Show \d+ catalogs? you cannot read$/ }).click();
    const heads = await grid.getByRole('columnheader').allInnerTexts();
    assert.deepEqual(heads.map((h) => h.trim()), ['Catalog', 'Access']);
    assert.ok(asked.includes('1') || asked.includes('true'), 'the list asks for the catalogs the person may only browse');
    assert.equal(await step.getByRole('button', { name: /Request Access/ }).count(), 1, 'one Request Access, for the locked catalog');
    assert.equal(await step.getByRole('checkbox', { name: 'locked', exact: true }).count(), 0);
    assert.equal(await step.getByRole('button', { name: /expand/i }).count(), 0, 'no expand below catalog level');
    assert.doesNotMatch(await step.innerText(), /could not read the table names/);
    await step.getByRole('button', { name: /Request Access/ }).click();
    await until(() => asked.some((a) => a.startsWith('request:') && a.includes('"locked"')), 'the access request names the locked catalog');
    await step.getByRole('checkbox', { name: 'beta', exact: true }).check();
    await step.getByRole('button', { name: 'Find suitable for me' }).click();
    const d = await draftOf(page);
    assert.deepEqual(d.scopeCatalogs, ['beta']);
    assert.equal(await page.locator('output[aria-label="Edit step"]').innerText(), 'tree', 'moves to the classification step');
  } finally { await ui.close(); }
});

test('REQ-593 W5: with no catalog selected, Find suitable for me takes every accessible catalog (must-fail on the base)', async () => {
  const ui = await openUi('wizStep', {}, '&step=find', { mount: world(), ...withDraft({ catalogs: [] }) });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="find"]');
    await step.getByRole('button', { name: 'Find suitable for me' }).click();
    await until(async () => (await draftOf(page)).scopeCatalogs?.length === 2, 'two accessible catalogs');
    assert.deepEqual((await draftOf(page)).scopeCatalogs, ['alpha', 'beta']);
  } finally { await ui.close(); }
});

test('REQ-593 W6 W3: "choose myself" is an Object | Access grid, catalog to schema to table loaded lazily, at least 720px wide at 1280x800 (must-fail on the base)', async () => {
  asked.length = 0;
  const ui = await openUi('wizStep', {}, '&step=data', { mount: world(), ...withDraft({ dataChoice: 'choose' }) });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    const step = page.locator('[data-wiz-step="data"]');
    const grid = step.getByRole('table');
    await grid.waitFor({ timeout: 15000 });
    await step.getByRole('button', { name: /^Show \d+ catalogs? you cannot read$/ }).click();
    assert.deepEqual((await grid.getByRole('columnheader').allInnerTexts()).map((h) => h.trim()), ['Object', 'Access']);
    assert.ok((await grid.boundingBox()).width >= 720, 'the grid uses the dialog width');
    assert.ok(!asked.some((a) => a.startsWith('schemas:')), 'nothing below the catalogs is read before it is opened');
    await step.getByRole('button', { name: /Expand alpha/i }).click();
    await step.getByText('sales', { exact: true }).waitFor({ timeout: 15000 });
    assert.equal(await step.getByRole('button', { name: /Request Access/ }).count(), 2, 'locked catalog and hr schema');
    await step.getByRole('button', { name: /Expand alpha.sales/i }).click();
    await step.getByText('orders', { exact: true }).waitFor({ timeout: 15000 });
    assert.ok(asked.includes('tables:alpha.sales'));
  } finally { await ui.close(); }
});

test('REQ-593 W1: each choice of the find-or-choose step shows an icon (must-fail on the base)', async () => {
  const ui = await openUi('wizStep', {}, '&step=kind', withDraft({}));
  try {
    const step = ui.page.locator('[data-wiz-step="kind"]');
    await step.waitFor({ timeout: 15000 });
    assert.equal(await step.locator('button[data-wiz-kind] svg').count(), 2);
  } finally { await ui.close(); }
});

const LONG = `shutterstock_free_sample_dataset_people_detection_200_high_res_images_metadata_${'x'.repeat(20)}`;
test('RC2-W1-02: a 90+ character catalog name is cut with an ellipsis and a title, stays clear of the Access cell, and a click on the name expands it (must-fail on the base)', async () => {
  const mount = (app) => {
    app.get('/api/catalogs', (req, res) => res.json({ catalogs: [{ name: LONG, readable: false, inspire_readable: false }], truncated: false }));
    app.get('/api/catalogs/:catalog/schemas', (req, res) => res.json({ schemas: [{ name: 'sales', full_name: `${req.params.catalog}.sales`, readable: true, inspire_readable: true }] }));
  };
  const ui = await openUi('wizStep', {}, '&step=data', { mount, ...withDraft({ dataChoice: 'choose' }) });
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1280, height: 800 });
    const step = page.locator('[data-wiz-step="data"]');
    await step.getByRole('table').waitFor({ timeout: 15000 });
    await step.getByRole('button', { name: /^Show \d+ catalogs? you cannot read$/ }).click();
    const name = step.locator('[data-grid-name]').first();
    assert.ok(LONG.length >= 90);
    assert.equal(await name.getAttribute('title'), LONG);
    const n = await name.boundingBox();
    const a = await step.getByRole('button', { name: /Request Access/ }).boundingBox();
    assert.ok(n.x + n.width <= a.x, `name ends at ${n.x + n.width}, Access starts at ${a.x}`);
    await name.click();
    await step.getByText('sales', { exact: true }).waitFor({ timeout: 15000 });
  } finally { await ui.close(); }
});

test('RC2-W1-02b: with checkboxes, a locked catalog row and an accessible one have their icon at the same left edge (must-fail on the base)', async () => {
  const ui = await openUi('wizStep', {}, '&step=find', { mount: world(), ...withDraft({ catalogs: [] }) });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="find"]');
    await step.getByRole('table').waitFor({ timeout: 15000 });
    await step.getByRole('button', { name: /^Show \d+ catalogs? you cannot read$/ }).click();
    const x = async (name) => (await step.locator(`tr[data-grid-row="${name}"] svg`).first().boundingBox()).x;
    const [ok, locked] = [await x('alpha'), await x('locked')];
    assert.ok(Math.abs(ok - locked) <= 1, `accessible icon at ${ok}, locked icon at ${locked}`);
  } finally { await ui.close(); }
});

test('RC3-W2b-02: while the catalogs load the Data step shows skeleton rows and a running count, not a bare "Loading your catalogs" (must-fail on the base)', async () => {
  const mount = (app) => app.get('/api/catalogs', (req, res) => setTimeout(() => res.json({ catalogs: [{ name: 'alpha', readable: true, inspire_readable: true }], truncated: false }), 4500));
  const ui = await openUi('wizStep', {}, '&step=data', { mount, ...withDraft({ dataChoice: 'choose' }) });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="data"]');
    await until(async () => /Loading your catalogs[\s\S]*\b[1-9]\d* ?s\b/.test(await step.innerText()), 'a seconds count beside "Loading your catalogs"', 4000);
    assert.ok(await step.locator('[data-grid-skeleton]').count() >= 3, 'skeleton rows while loading');
  } finally { await ui.close(); }
});

test('RC3-W2b-04: catalogs that show Request Access are listed after the readable ones, with a one-line note that they cannot be ticked (must-fail on the base)', async () => {
  const mount = (app) => app.get('/api/catalogs', (req, res) => res.json({ catalogs: [
    { name: 'aaa_locked', readable: false, inspire_readable: false },
    { name: 'alpha', readable: true, inspire_readable: true },
    { name: 'beta', readable: true, inspire_readable: true },
  ], truncated: false }));
  const ui = await openUi('wizStep', {}, '&step=data', { mount, ...withDraft({ dataChoice: 'choose' }) });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="data"]');
    await step.getByRole('table').waitFor({ timeout: 15000 });
    await step.getByRole('button', { name: /^Show \d+ catalogs? you cannot read$/ }).click();
    assert.deepEqual(await step.locator('[data-grid-row]').evaluateAll((rows) => rows.map((r) => r.getAttribute('data-grid-row'))), ['alpha', 'beta', 'aaa_locked']);
    assert.match(await step.innerText(), /cannot be ticked/);
  } finally { await ui.close(); }
});

test('RC6-W0-01 REQ-597 A7: a Request Access row says which grant is missing and who gives it (must-fail on the base)', async () => {
  const mount = (app) => app.get('/api/catalogs', (req, res) => res.json({ catalogs: [
    { name: 'aaa_locked', readable: false, inspire_readable: false },
    { name: 'owned_locked', readable: false, inspire_readable: false, owner: 'Dana Data' },
    { name: 'alpha', readable: true, inspire_readable: true },
  ], truncated: false }));
  const ui = await openUi('wizStep', {}, '&step=data', { mount, ...withDraft({ dataChoice: 'choose' }) });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="data"]');
    await step.getByRole('table').waitFor({ timeout: 15000 });
    await step.getByRole('button', { name: /^Show \d+ catalogs? you cannot read$/ }).click();
    // REQ-606 T-606-13: the row says "No access · Request"; the missing grant and who gives it are in the status tooltip
    assert.match(await step.locator('[data-grid-row="aaa_locked"] [data-grid-status]').getAttribute('title'), /USE CATALOG.*your data owner/i);
    assert.match(await step.locator('[data-grid-row="owned_locked"] [data-grid-status]').getAttribute('title'), /USE CATALOG.*Dana Data/);
  } finally { await ui.close(); }
});

// RC6-DIS-11 / T-DIS-03: the Data step's selection bar (REQ-606; was the side card "Your discovery so far") shows the counts of what is ticked: "1 schema", "holds N tables" (must-fail on the base).
test('RC6-DIS-11: ticking a schema and then a whole catalog puts the counts in the selection bar', async () => {
  const ui = await openUi('choose', { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] }, '', { mount: (app) => {
    world()(app);
    app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'alpha', schemas: 2, tables: 7 }] }));
  } });
  try {
    await ui.page.locator('[data-start-new]').first().click();
    const dialog = ui.page.getByRole('dialog', { name: /Start New Discovery/ });
    await dialog.waitFor({ timeout: 15000 });
    const next = () => dialog.getByRole('button', { name: /^Next$/ });
    await dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Example Co'); // REQ-606: the name is on Start
    await until(async () => !(await next().isDisabled()), 'Next is on once Start has a name', 10000);
    await next().click();
    await dialog.locator('[data-wiz-path="discover"]').click(); // REQ-792: the path is picked on step 2
    await next().click();
    await toData(dialog);
    const step = dialog.locator('[data-wiz-step="data"]');
    await step.getByRole('table').waitFor({ timeout: 15000 });
    await step.getByRole('button', { name: /Expand alpha$/i }).click();
    await step.getByRole('checkbox', { name: 'alpha.sales' }).click();
    const side = dialog.locator('[data-wiz-selection-counts]'); // REQ-606 T-606-10: the sticky selection bar shows the counts (was the side card chips "holds N tables")
    await until(async () => /1 schema/.test(await side.innerText()) && /\b1 table\b/.test(await side.innerText()), `schema counts, got: ${await side.innerText()}`, 8000);
    await step.getByRole('checkbox', { name: 'alpha', exact: true }).click();
    await until(async () => /1 catalog/.test(await side.innerText()) && /\b7 tables\b/.test(await side.innerText()), `catalog counts, got: ${await side.innerText()}`, 8000);
  } finally { await ui.close(); }
});

// RC6-AUD-02 / T-AUD-03-01: a table the person's own read probe refused (the listing marks it request:'person') is Request Access with no checkbox, never Accessible.
test('RC6-AUD-02: a listed table the person cannot read shows Request Access and cannot be ticked', async () => {
  const ui = await openUi('wizStep', {}, '&step=data', { mount: (app) => {
    app.get('/api/catalogs', (_req, res) => res.json({ catalogs: [{ name: 'alpha', readable: true, inspire_readable: true }], truncated: false }));
    app.get('/api/catalogs/:catalog/schemas', (req, res) => res.json({ schemas: [{ name: 'sales', full_name: `${req.params.catalog}.sales`, readable: true, inspire_readable: true }] }));
    app.get('/api/tables/:catalog/:schema', (req, res) => res.json({ tables: [
      { name: 'orders', full_name: 'alpha.sales.orders', readable: true, pickable: false, request: 'person', inspire_readable: null },
      { name: 'items', full_name: 'alpha.sales.items', readable: true, pickable: true, inspire_readable: null },
      { name: 'vault', full_name: 'alpha.sales.vault', readable: false, owner: 'Dana Data', inspire_readable: true }, // C87-593A-REFUSAL: only the App reads it
    ], count: 3, metric_views: [] }));
  }, ...withDraft({ dataChoice: 'choose' }) });
  try {
    const step = ui.page.locator('[data-wiz-step="data"]');
    await step.getByRole('table').waitFor({ timeout: 15000 });
    await step.getByRole('button', { name: /Expand alpha$/i }).click();
    await step.getByRole('button', { name: /Expand alpha.sales$/i }).click();
    await step.getByText('orders', { exact: true }).waitFor({ timeout: 15000 });
    const orders = step.locator('[data-grid-row="alpha.sales.orders"]');
    assert.equal(await orders.getByRole('button', { name: /Request Access/ }).count(), 1, 'the refused table asks for access');
    assert.equal(await orders.getByRole('checkbox').count(), 0, 'and cannot be ticked');
    assert.equal(await step.locator('[data-grid-row="alpha.sales.items"]').getByRole('checkbox').count(), 1, 'a readable table is still ticked');
    // C87-593A-REFUSAL: a table the person cannot read stays listed, is never Accessible or tickable even when the App reads it, and says who to ask for SELECT
    const vault = step.locator('[data-grid-row="alpha.sales.vault"]');
    await vault.waitFor({ timeout: 15000 });
    assert.equal(await vault.getByRole('checkbox').count(), 0, 'a table only the App reads cannot be ticked');
    assert.doesNotMatch(await vault.innerText(), /Accessible/, 'and is not labelled Accessible');
    assert.match(await vault.innerText(), /No access/);
    assert.match(await vault.innerText(), /Ask Dana Data for SELECT/);
  } finally { await ui.close(); }
});

// C19-OAUTH (Amr 23:55Z screenshot): Request Access refused with the workspace's raw OAuth scope error must not print that string beside the
// button. The row shows one plain sentence; the raw text sits only under the collapsed Technical details (must-fail on 0b97ccde9).
test('C19-OAUTH: a Request Access refused for a missing OAuth scope shows one plain sentence, the raw scope text only under collapsed Technical details (must-fail on 0b97ccde9)', async () => {
  const RAW = "Provided OAuth token does not have required scopes: 'unity-catalog' [ReqId: abc-123]";
  const mount = (app) => {
    app.get('/api/catalogs', (req, res) => res.json({ catalogs: [
      { name: 'alpha', readable: true, inspire_readable: true },
      { name: 'locked', readable: false, inspire_readable: false },
    ], truncated: false }));
    app.post('/api/access-request', (req, res) => res.status(403).json({ error: RAW }));
  };
  const ui = await openUi('wizStep', {}, '&step=data', { mount, ...withDraft({ dataChoice: 'choose' }) });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="data"]');
    await step.getByRole('table').waitFor({ timeout: 15000 });
    await step.getByRole('button', { name: /^Show \d+ catalogs? you cannot read$/ }).click();
    const row = step.locator('[data-grid-row="locked"]');
    await row.getByRole('button', { name: /Request Access/ }).click();
    const alert = row.getByRole('alert');
    await alert.first().waitFor({ timeout: 15000 });
    const said = (await alert.first().innerText()).trim();
    assert.ok(said.length > 0, 'the refusal is told in the row');
    assert.doesNotMatch(said, /OAuth|ReqId|required scopes|unity-catalog/i, `the row sentence is plain, got: ${said}`);
    assert.match(said, /^[^.!?]+[.!?]?$/, `one sentence, got: ${said}`);
    assert.doesNotMatch(await row.innerText(), /OAuth|ReqId|required scopes/i, 'no raw scope text is visible anywhere in the row');
    const details = row.locator('[data-technical-details]');
    assert.equal(await details.count(), 1, 'the raw text is kept under Technical details');
    assert.equal(await details.evaluate((d) => d.open), false, 'Technical details stay collapsed');
    assert.match(await details.evaluate((d) => d.textContent), /does not have required scopes/, 'the raw scope text is inside Technical details');
  } finally { await ui.close(); }
});

// RC11K5-K04-01 (T-SEC-02/06/08): a Request that did not go opens the Permission Required dialog with the grant to copy; the row line is plain and inside the cell.
test('RC11K5-K04-01: a refused Request Access opens the Permission Required dialog and the row line is plain and not clipped', async () => {
  const mount = (app) => {
    app.get('/api/catalogs', (req, res) => res.json({ catalogs: [
      { name: 'alpha', readable: true, inspire_readable: true },
      { name: 'locked', readable: false, inspire_readable: false },
    ], truncated: false }));
    app.post('/api/access-request', (req, res) => res.json({ sent: false, results: [{ full_name: 'locked', for: 'inspire', sent: false, destinations: [], reason: 'Inspire could not file this request for its own account, so ask your data owner to give it access', statements: ['GRANT USE CATALOG ON CATALOG `locked` TO `app-sp`'] }] }));
  };
  const ui = await openUi('wizStep', {}, '&step=data', { mount, ...withDraft({ dataChoice: 'choose' }) });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="data"]');
    await step.getByRole('table').waitFor({ timeout: 15000 });
    await step.getByRole('button', { name: /^Show \d+ catalogs? you cannot read$/ }).click();
    const row = step.locator('[data-grid-row="locked"]');
    await row.getByRole('button', { name: /Request Access/ }).click();
    await page.getByText(/Permission Required/i).first().waitFor({ timeout: 15000 });
    const said = (await row.locator('[role="alert"]').first().innerText()).trim();
    assert.doesNotMatch(said, /principal|ID is missing/i, said);
    const box = await row.locator('[role="alert"]').first().boundingBox();
    assert.ok(box && box.x + box.width <= page.viewportSize().width, 'the row line is not clipped at the right edge');
  } finally { await ui.close(); }
});

// REQ-646 (c27 sw1a): one Unity Catalog icon set. The Data grid and the Classify lists draw catalog, schema and table with the same shared
// icon ([data-uc-icon=<level>], same SVG on both screens); the three differ, and a catalog is never drawn as a database cylinder.
test('REQ-646: the Data grid and Classify show the same catalog, schema and table icons, and a catalog is not a database (fails on f5a780647)', async () => {
  const svgOf = (loc) => loc.evaluate((el) => el.innerHTML.replace(/\s+/g, ' ').trim());
  const grid = await openUi('wizStep', {}, '&step=data', { mount: world(), ...withDraft({ dataChoice: 'choose' }) });
  const seen = {};
  try {
    const step = grid.page.locator('[data-wiz-step="data"]');
    await step.getByRole('table').waitFor({ timeout: 15000 });
    await step.getByRole('button', { name: /Expand alpha/i }).first().click();
    await step.getByRole('button', { name: /Expand alpha.sales/i }).click();
    await step.getByText('orders', { exact: true }).waitFor({ timeout: 15000 });
    for (const [level, fqn] of [['catalog', 'alpha'], ['schema', 'alpha.sales'], ['table', 'alpha.sales.orders']]) {
      seen[level] = await svgOf(step.locator(`[data-grid-row="${fqn}"] [data-uc-icon="${level}"]`));
    }
  } finally { await grid.close(); }
  assert.equal(new Set(Object.values(seen)).size, 3, 'catalog, schema and table icons differ');
  assert.doesNotMatch(seen.catalog, /<ellipse/, 'a catalog is not drawn as a database cylinder');
  const tree = { partial: false, catalogs: [{ level: 'catalog', name: 'main', fqn: 'main', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 1, children: [
    { level: 'schema', name: 'sales', fqn: 'main.sales', kind: 'business', in: true, reason: 'Business schema', tables: 1, children: [
      { level: 'table', name: 'orders', fqn: 'main.sales.orders', in: true, reason: 'Business table', tables: 1 }] }] }] };
  const cls = await openUi('wizStep', {}, '&step=tree', { mount: (app) => app.post('/api/inspire/scope/classify', (_req, res) => res.json(tree)) });
  try {
    const step = cls.page.locator('[data-wiz-step="tree"]');
    await step.locator('[data-tree-totals]').waitFor({ timeout: 15000 });
    await step.locator('[data-tree-expand="main.sales"]').first().click({ timeout: 15000 });
    for (const [level, fqn] of [['catalog', 'main'], ['schema', 'main.sales'], ['table', 'main.sales.orders']]) {
      assert.equal(await svgOf(step.locator(`[data-tree-item="${fqn}"] [data-uc-icon="${level}"]`).first()), seen[level], `Classify draws the ${level} with the Data grid icon`);
    }
  } finally { await cls.close(); }
});

test('REQ-1418 REQ-593a: at 1280x800 the Ask-for-SELECT line of an unreadable table wraps inside the grid and is not clipped (must-fail with whitespace-normal reverted)', async () => {
  const owner = 'Dana Data-Platform Stewardship And Governance Office';
  const ui = await openUi('wizStep', {}, '&step=data', { mount: (app) => {
    app.get('/api/catalogs', (_req, res) => res.json({ catalogs: [{ name: 'alpha', readable: true, inspire_readable: true }], truncated: false }));
    app.get('/api/catalogs/:catalog/schemas', (req, res) => res.json({ schemas: [{ name: 'sales', full_name: `${req.params.catalog}.sales`, readable: true, inspire_readable: true }] }));
    app.get('/api/tables/:catalog/:schema', (_req, res) => res.json({ tables: [
      { name: 'orders', full_name: 'alpha.sales.orders', readable: true, pickable: false, request: 'person', owner, inspire_readable: null },
    ], count: 1, metric_views: [] }));
  }, ...withDraft({ dataChoice: 'choose' }) });
  try {
    await ui.page.setViewportSize({ width: 1280, height: 800 });
    const step = ui.page.locator('[data-wiz-step="data"]');
    await step.getByRole('table').waitFor({ timeout: 15000 });
    await step.getByRole('button', { name: /Expand alpha$/i }).click();
    await step.getByRole('button', { name: /Expand alpha.sales$/i }).click();
    const ask = step.locator('[data-grid-row="alpha.sales.orders"] [data-grid-ask]');
    await ask.waitFor({ timeout: 15000 });
    const m = await ask.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const cell = el.closest('td').getBoundingClientRect();
      return { white: getComputedStyle(el).whiteSpace, right: box.right, cellRight: cell.right, scroll: el.scrollWidth, client: el.clientWidth };
    });
    assert.notEqual(m.white, 'nowrap', 'the ask line may wrap');
    assert.ok(m.right <= m.cellRight + 1, `the ask line stays inside its cell (${m.right} <= ${m.cellRight})`);
    assert.ok(m.scroll <= m.client + 1, 'and its text is not clipped');
  } finally { await ui.close(); }
});
