// REQ-606 lane ux_2 (T-606-08..13): the Data step. One segmented find/choose choice, a sticky selection bar above the grid, a tri-state grid that stores
// the highest fully-ticked ancestor, a dev pill on the row, a one-line locked status and 24 px targets. Mounted alone through the wizStep harness;
// window.__WIZ_PROPS__ stands in for the shell's count and checks props (interface I3).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const init = (draft, props = {}) => ({ init: (page) => page.addInitScript(([d, p]) => { window.__WIZ_DRAFT__ = d; window.__WIZ_PROPS__ = p; }, [draft, props]) });
const draftOf = async (page) => JSON.parse(await page.locator('output[aria-label="Wizard draft"]').innerText());
const world = (extra = []) => (app) => {
  const kid = (c, n, ok = true) => ({ name: n, full_name: `${c}.${n}`, readable: ok, inspire_readable: ok });
  app.get('/api/catalogs', (_req, res) => res.json({ catalogs: [
    { name: 'alpha', readable: true, inspire_readable: true }, { name: 'gamma', readable: true, inspire_readable: true },
    { name: 'dev_sandbox', readable: true, inspire_readable: true }, { name: 'locked', readable: false, inspire_readable: false },
    ...extra.map((name) => ({ name, readable: true, inspire_readable: true })),
  ], truncated: false }));
  app.get('/api/catalogs/:catalog/schemas', (req, res) => res.json({ schemas: req.params.catalog === 'gamma' ? ['s1', 's2', 's3'].map((n) => kid('gamma', n)) : [kid(req.params.catalog, 'sales')] }));
  app.get('/api/tables/:catalog/:schema', (req, res) => res.json({ tables: [{ name: 'orders', full_name: `${req.params.catalog}.${req.params.schema}.orders`, readable: true }], count: 1, metric_views: [] }));
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'alpha', schemas: 1, tables: 3 }] }));
};
const open = (draft = { dataChoice: 'choose' }, props = {}, extra = []) => openUi('wizStep', {}, '&step=data', { mount: world(extra), ...init(draft, props) });
const stepOf = (page) => page.locator('[data-wiz-step="data"]');

test('T-606-08: one Data step with two segmented buttons; no own heading and no business name field (must-fail on the base)', async () => {
  const ui = await open({ dataChoice: 'find' });
  const { page } = ui;
  try {
    const step = stepOf(page);
    const find = step.getByRole('button', { name: 'Let Inspire find suitable data' });
    const choose = step.getByRole('button', { name: 'Let me choose' });
    await find.waitFor({ timeout: 15000 });
    assert.equal(await find.getAttribute('aria-pressed'), 'true');
    assert.equal(await choose.getAttribute('aria-pressed'), 'false');
    await step.getByRole('radiogroup', { name: 'Catalog scope' }).waitFor({ timeout: 15000 }); // docs#11: the scope cards
    assert.equal(await step.getByRole('table').count(), 0);
    await choose.click();
    await step.getByRole('table').waitFor({ timeout: 15000 });
    assert.equal(await choose.getAttribute('aria-pressed'), 'true');
    assert.equal(await find.getAttribute('aria-pressed'), 'false');
    assert.equal((await draftOf(page)).dataChoice, 'choose');
    assert.equal(await step.getByRole('radiogroup', { name: 'Catalog scope' }).count(), 0);
    await find.click();
    await step.getByRole('radiogroup', { name: 'Catalog scope' }).waitFor({ timeout: 15000 });
    assert.equal(await step.locator('h2, h3').count(), 0, 'the shell draws the heading');
    assert.equal(await step.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').count(), 0, 'no business name field');
  } finally { await ui.close(); }
});

test('T-606-09: the first grid row is within 220 px of the step top at 1440x900 and the selection bar stays visible while scrolling (must-fail on the base)', async () => {
  const ui = await open({ dataChoice: 'choose' }, {}, Array.from({ length: 40 }, (_, i) => `bulk_${String(i).padStart(2, '0')}`));
  const { page } = ui;
  try {
    await page.setViewportSize({ width: 1440, height: 900 });
    const step = stepOf(page);
    await step.getByRole('table').waitFor({ timeout: 15000 });
    const top = (await step.boundingBox()).y;
    const row = (await step.locator('[data-grid-row]').first().boundingBox()).y;
    assert.ok(row - top <= 220, `first row ${row - top} px below the step top`);
    const bar = step.locator('[data-wiz-selection]');
    await bar.waitFor({ timeout: 5000 });
    assert.ok((await bar.boundingBox()).y < row, 'the bar is above the grid');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const after = await bar.boundingBox();
    assert.ok(after.y >= 0 && after.y < 200, `the bar stayed in view, at y=${after.y}`);
  } finally { await ui.close(); }
});

test('T-606-10: the bar shows counts only, never a picked name; View all lists the picks (must-fail on the base)', async () => {
  const ui = await open({ dataChoice: 'choose' }, { count: 12 });
  const { page } = ui;
  try {
    const step = stepOf(page);
    await step.getByRole('table').waitFor({ timeout: 15000 });
    await step.getByRole('checkbox', { name: 'alpha', exact: true }).check();
    await step.getByRole('button', { name: /Expand gamma$/i }).click();
    await step.getByRole('checkbox', { name: 'gamma.s1' }).check();
    await step.getByRole('checkbox', { name: 'gamma.s2' }).check();
    const bar = step.locator('[data-wiz-selection]');
    await until(async () => /1 catalog · 2 schemas · 12 tables/.test(await bar.innerText()), `counts, got: ${await bar.innerText()}`, 5000);
    assert.doesNotMatch(await bar.innerText(), /alpha|gamma/);
    await bar.getByRole('button', { name: 'View all' }).click();
    const list = await bar.locator('[data-wiz-selection-all]').innerText();
    assert.match(list, /alpha/);
    assert.match(list, /gamma\.s1/);
  } finally { await ui.close(); }
});

test('T-606-11: tri-state parent; the draft holds the highest fully-ticked ancestor (must-fail on the base)', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    const step = stepOf(page);
    await step.getByRole('table').waitFor({ timeout: 15000 });
    await step.getByRole('button', { name: /Expand gamma$/i }).click();
    const gamma = step.getByRole('checkbox', { name: 'gamma', exact: true });
    const state = () => gamma.evaluate((el) => ({ checked: el.checked, indeterminate: el.indeterminate }));
    await step.getByRole('checkbox', { name: 'gamma.s1' }).check();
    await step.getByRole('checkbox', { name: 'gamma.s2' }).check();
    assert.deepEqual(await state(), { checked: false, indeterminate: true });
    assert.deepEqual((await draftOf(page)).chosen, ['gamma.s1', 'gamma.s2']);
    await step.getByRole('checkbox', { name: 'gamma.s3' }).check();
    assert.deepEqual(await state(), { checked: true, indeterminate: false });
    assert.deepEqual((await draftOf(page)).chosen, ['gamma'], 'the catalog, not its schemas');
    await step.getByRole('checkbox', { name: 'gamma.s2' }).uncheck();
    assert.deepEqual(await state(), { checked: false, indeterminate: true });
    assert.deepEqual([...(await draftOf(page)).chosen].sort(), ['gamma.s1', 'gamma.s3']);
  } finally { await ui.close(); }
});

test('T-606-12: dev pill on the row; one warning line in the bar with a Why? toggle holding the advice; over the threshold one line too (must-fail on the base)', async () => {
  const ui = await open({ dataChoice: 'choose' }, {});
  const { page } = ui;
  try {
    const step = stepOf(page);
    await step.getByRole('table').waitFor({ timeout: 15000 });
    assert.equal(await step.locator('tr[data-grid-row="dev_sandbox"] [data-wiz-dev-warning]').count(), 1, 'the pill sits on the dev row');
    assert.equal(await step.locator('tr[data-grid-row="gamma"] [data-wiz-dev-warning]').count(), 0);
    await step.getByRole('checkbox', { name: 'dev_sandbox', exact: true }).check();
    const warn = step.locator('[data-wiz-selection] [data-wiz-selection-warning]');
    await warn.waitFor({ timeout: 5000 });
    assert.match(await warn.innerText(), /dev/i);
    assert.ok((await warn.boundingBox()).height < 32, 'one line');
    assert.equal(await step.locator('[data-production-advice]').count(), 0, 'the advice waits behind Why?');
    await step.getByRole('button', { name: 'Why?' }).click();
    assert.match(await step.locator('[data-production-advice]').innerText(), /production/i);
  } finally { await ui.close(); }
  const over = await open({ dataChoice: 'choose', chosen: ['alpha'] }, { count: 40 });
  try {
    const warn = stepOf(over.page).locator('[data-wiz-selection] [data-wiz-selection-warning]');
    await warn.waitFor({ timeout: 15000 });
    assert.match(await warn.innerText(), /40 tables/);
    assert.ok((await warn.boundingBox()).height < 32, 'one line');
  } finally { await over.close(); }
});

test('T-606-13: a locked row reads "No access · Request" with the reason as tooltip; chevrons and checkboxes are at least 24x24 (must-fail on the base)', async () => {
  const ui = await open();
  const { page } = ui;
  try {
    const step = stepOf(page);
    await step.getByRole('table').waitFor({ timeout: 15000 });
    const status = step.locator('tr[data-grid-row="locked"] [data-grid-status]');
    assert.equal((await status.innerText()).trim(), 'No access · Request');
    assert.match(await status.getAttribute('title'), /USE CATALOG/);
    assert.ok((await status.boundingBox()).height < 32, 'one line');
    const small = await step.locator('tr[data-grid-row="alpha"]').evaluate((row) => [...row.querySelectorAll('button[aria-expanded], input[type=checkbox]')]
      .map((el) => { const r = (el.closest('label') || el).getBoundingClientRect(); return [el.getAttribute('aria-label'), r.width, r.height]; }).filter(([, w, h]) => w < 24 || h < 24));
    assert.deepEqual(small, []);
    const chevrons = await step.locator('button[aria-expanded]').count();
    assert.ok(chevrons > 0);
  } finally { await ui.close(); }
});
