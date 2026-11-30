// REQ-593 C3, W3-W6: the catalog grid. Find-for-me lists catalogs as Catalog | Access (Accessible or Request Access, no expand), with a
// "Find suitable for me" button that moves on with the accessible catalogs; "I'll choose myself" is the same grid as Object | Access, expanding
// catalog to schema to table, lazily, full dialog width. Rendered alone through the harness (open=wizStep).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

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
    assert.match(await step.locator('[data-grid-row="aaa_locked"]').innerText(), /USE CATALOG.*your data owner/i);
    assert.match(await step.locator('[data-grid-row="owned_locked"]').innerText(), /USE CATALOG.*Dana Data/);
  } finally { await ui.close(); }
});
