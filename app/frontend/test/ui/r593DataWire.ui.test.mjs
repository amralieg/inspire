// REQ-593 W5/W6 (RC1-W6-06): in the real wizard, Let me choose shows the Object | Access grid on the Data step, a locked catalog has
// Request Access, a ticked catalog is the launch scope (Review shows it, the launch sends it) and the old picker is not a second list.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);
// REQ-606 nav rule: click the choose button wherever it shows, press Next until the Data step shows, fill the business name wherever its field shows.
const toData = async (dialog) => {
  const data = dialog.locator('[data-wiz-step="data"]');
  const choose = dialog.locator('[data-wiz-kind="choose"]');
  const path = dialog.locator('[data-wiz-path="discover"]');
  const name = dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division');
  for (let i = 0; i < 6 && !(await data.isVisible()); i++) {
    if (await name.count()) await name.fill('Example Co');
    if (await choose.isVisible()) await choose.click();
    if (await path.isVisible()) await path.click(); // REQ-792: the path is picked on step 2
    await next(dialog).click();
  }
  if (await choose.isVisible() && (await choose.getAttribute('aria-pressed')) !== 'true') await choose.click();
};

// REQ-600: both data choices end in Classify..Advanced and launch through launchPlan; the page reads a double that records the call.
// REQ-600: the classifier and domains answers give the Runs step one run, so the walk to Start is not blocked by an empty plan.
const treeOf = (cats) => ({ catalogs: cats.map(([c, sch, tabs]) => ({ fqn: c, level: 'catalog', in: true, reason: '', children: [{ fqn: `${c}.${sch}`, level: 'schema', in: true, reason: '', children: tabs.map((t) => ({ fqn: `${c}.${sch}.${t}`, level: 'table', in: true, reason: '', comment: '', children: [] })) }] })) });
const withFind = (fn, cats = [['alpha', 's', ['orders']]]) => (app) => {
  if (fn) fn(app);
  app.post('/api/inspire/scope/classify', (req, res) => res.json(treeOf(cats.map(([c, sch, tabs]) => [c, sch, tabs.length > 1 ? tabs : [...tabs, 'items']])))); // C36-W1b-04: Next needs two tables in; the plan still holds the one named
  app.post('/api/inspire/domains/propose', (req, res) => res.json({ domains: [{ name: 'Sales', tables: cats.flatMap(([c, sch, tabs]) => tabs.map((t) => `${c}.${sch}.${t}`)), subdomains: [] }] }));
};
const init = (page) => page.addInitScript(() => {
  window.__launchCalls = [];
  window.__INSPIRE_RUN_PLAN_CLIENT__ = { launchPlan: async (runs, options) => { window.__launchCalls.push({ runs, options }); return { runs: [{ session_id: '7', run_id: '99' }] }; } };
});

const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };
const next = (dialog) => dialog.getByRole('button', { name: 'Next', exact: true });
// REQ-642 (supersedes REQ-606's More settings place): the data filters are their own Filters step after Links; Next until it shows.
const openSettings = async (dialog) => {
  const filters = dialog.locator('[data-wiz-step="filters"]');
  for (let i = 0; i < 6 && !(await filters.isVisible()); i += 1) await next(dialog).click();
  await filters.waitFor({ timeout: 5000 });
};
// Next until Review & start shows (the step count is not fixed: REQ-642 adds Filters).
const toReview = async (dialog) => {
  const startBtn = dialog.locator('[data-wiz-start]');
  for (let i = 0; i < 8 && !(await startBtn.isVisible()); i += 1) { await until(async () => !(await next(dialog).isDisabled()), 'Next unlocks', 15000); await next(dialog).click(); }
};
const mount = (app) => {
  app.get('/api/catalogs', (_req, res) => res.json({ catalogs: [
    { name: 'alpha', readable: true, inspire_readable: true },
    { name: 'locked', readable: false, inspire_readable: false },
  ], truncated: false }));
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'alpha', schemas: 1, tables: 3 }] }));
};

test('REQ-593 W5/W6: the choose flow Data step is the Object | Access grid and its ticks are the launch scope (must-fail on the base)', async () => {
  const ui = await openUi('choose', EMPTY, '', { mount: withFind(mount), init });
  const { page } = ui;
  let classifyBody = '';
  page.on('request', (r) => { if (/scope\/classify/.test(r.url())) classifyBody = r.postData() || ''; });
  try {
    await page.locator('[data-start-new]').first().click();
    const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.waitFor({ timeout: 15000 });
    await toData(dialog);
    const data = dialog.locator('[data-wiz-step="data"]');
    const grid = data.getByRole('table');
    await grid.waitFor({ timeout: 15000 });
    assert.deepEqual((await grid.getByRole('columnheader').allInnerTexts()).map((h) => h.trim()), ['Object', 'Access']); // (a)
    await data.locator('[data-grid-locked-toggle]').click(); // c24_wizA #5: no-access catalogs sit behind one "Show N catalogs you cannot read" row
    assert.equal(await data.getByRole('button', { name: /Request Access/ }).count(), 1, 'the locked catalog has Request Access'); // (b)
    assert.equal(await data.locator('button[title="alpha"]').count(), 0, 'no second catalog list from the old picker'); // (d)
    assert.equal(await data.getByRole('table').count(), 1, 'one list');
    await data.getByRole('checkbox', { name: 'alpha', exact: true }).check();
    await until(async () => !(await next(dialog).isDisabled()), 'Next is on once a catalog is ticked', 15000);
    // REQ-606: the side card is gone; the Data step's selection bar shows the ticked catalog and its table count
    const side = dialog.locator('[data-wiz-selection-counts]');
    await until(async () => /1 catalog/.test(await side.innerText()) && /3 tables/.test(await side.innerText()), 'the selection bar shows the ticked catalog and its table count'); // (c)
    await toReview(dialog);
    await dialog.locator('[data-wiz-start]').click();
    await until(async () => (await page.evaluate(() => window.__launchCalls.length)) === 1, 'one run was sent', 20000);
    const call = await page.evaluate(() => window.__launchCalls[0]);
    // REQ-600: the grid ticks are the scope the classifier is asked about, and the planned run holds that scope's tables
    assert.match(String(classifyBody), /alpha/, 'the launch reads the grid ticks');
    assert.deepEqual(call.runs[0].plan.core_tables, ['alpha.s.orders']);
  } finally { await ui.close(); }
});

test('REQ-593 W6: the choose flow Data step shows the table-count guidance above the threshold and not below it (must-fail on 0c880e05e)', async () => {
  const names = Array.from({ length: 11 }, (_v, i) => `t${String(i).padStart(2, '0')}`);
  const state = { ...EMPTY, catalogs: ['main'], schemas: { main: ['s'] }, tables: { 'main.s': names }, columnsByTable: {}, statements: {}, primaryKeys: [] };
  const ui = await openUi('choose', state, '', { mount: (app) => app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 11 }] })) });
  const { page } = ui;
  try {
    await page.locator('[data-start-new]').first().click();
    const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.waitFor({ timeout: 15000 });
    await toData(dialog);
    const data = dialog.locator('[data-wiz-step="data"]');
    await data.getByRole('button', { name: 'Expand main', exact: true }).click();
    await data.getByRole('button', { name: 'Expand main.s', exact: true }).click();
    const warn = data.getByRole('status').filter({ hasText: /will likely take longer/ });
    for (const t of names.slice(0, 10)) await data.getByRole('checkbox', { name: `main.s.${t}`, exact: true }).check();
    assert.equal(await warn.count(), 0, 'ten tables: no guidance');
    await data.getByRole('checkbox', { name: `main.s.${names[10]}`, exact: true }).check();
    await until(async () => (await warn.count()) === 1, 'eleven tables: the guidance shows in the Data step', 10000);
    assert.match(await warn.innerText(), /11 tables/);
    await data.getByRole('checkbox', { name: `main.s.${names[10]}`, exact: true }).uncheck();
    await until(async () => (await warn.count()) === 0, 'back to ten: the guidance is gone', 10000);
  } finally { await ui.close(); }
});

test('RC5-DIS-08: a catalog pick and a schema pick expand to their tables in Data Management and Relationships (must-fail on df9d1e961)', async () => {
  const names = ['orders', 'customers', 'items'];
  const state = { ...EMPTY, catalogs: ['main', 'other'], schemas: { main: ['s'], other: ['p'] }, tables: { 'main.s': names, 'other.p': names }, columnsByTable: {}, statements: {}, primaryKeys: [] };
  for (const [pick, kind] of [['main', 'catalog'], ['other.p', 'schema']]) {
    const ui = await openUi('choose', state, '', { mount: withFind((app) => { app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 3 }, { name: 'other', schemas: 1, tables: 3 }] })); }, [['main', 's', names], ['other', 'p', names]]), init });
    const { page } = ui;
    try {
      await page.locator('[data-start-new]').first().click();
      const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
      await dialog.waitFor({ timeout: 15000 });
      await toData(dialog);
      const data = dialog.locator('[data-wiz-step="data"]');
      if (kind === 'schema') { await data.getByRole('button', { name: 'Expand other', exact: true }).click(); }
      await data.getByRole('checkbox', { name: pick, exact: true }).check();
      await until(async () => !(await next(dialog).isDisabled()), 'Next is on once a pick is ticked', 15000);
      await openSettings(dialog); // REQ-600: Classify..Advanced, then the closed Advanced step's Settings tab
      await dialog.getByRole('button', { name: /Focus on part of your data/ }).click(); await dialog.getByRole('radio', { name: /Set filters by hand/ }).click(); // REQ-612 G2: by hand shows the column search
      const dm = dialog.locator('[data-data-management]');
      await dm.waitFor({ timeout: 15000 });
      // 63a723080 (K08-01): the wizard's Settings step no longer repeats Relationships (it lives once on Links), so the source/target lists are not here.
      assert.equal(await dm.locator('[data-section="relationships"]').count(), 0, `${kind} pick: Relationships is not repeated in Settings`);
      await until(async () => (await dm.getByPlaceholder(/column/i).count()) > 0, `${kind} pick: the picked tables load into the filter`, 15000);
      assert.equal(await dm.locator('[data-data-filters-empty]').count(), 0, `${kind} pick: not "Pick tables above"`);
      assert.ok(await dm.getByPlaceholder(/column/i).count() > 0, `${kind} pick: the column search shows`);
    } finally { await ui.close(); }
  }
});

test('RC6-DIS-01: Review lists the row filters and the use case label, and separates table names with ", " (must-fail on 20708f699)', async () => {
  const cols = (names) => names.map((column_name, i) => ({ column_name, data_type: 'STRING', ordinal_position: i + 1 }));
  const state = { ...EMPTY, catalogs: ['main'], schemas: { main: ['s'] }, tables: { 'main.s': ['orders', 'returns', 'items'] }, primaryKeys: [], statements: {},
    columnsByTable: { 'main.s.orders': cols(['brand_name', 'store_id']), 'main.s.returns': cols(['brand_name']) },
    valuesByColumn: { brand_name: ['Northwind', 'Costa'] }, readinessByFilter: { Northwind: '120', Costa: '80' },
    groupCountsByColumn: { brand_name: [{ brand_name: 'Northwind', records: '120' }, { brand_name: 'Costa', records: '80' }] } };
  const ui = await openUi('choose', state, '', { mount: withFind((app) => { app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 3 }] })); }, [['main', 's', ['orders', 'returns', 'items']]]), init });
  const { page } = ui;
  try {
    await page.locator('[data-start-new]').first().click();
    const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.waitFor({ timeout: 15000 });
    await toData(dialog);
    const data = dialog.locator('[data-wiz-step="data"]');
    await data.getByRole('button', { name: 'Expand main', exact: true }).click();
    await data.getByRole('button', { name: 'Expand main.s', exact: true }).click();
    await data.getByRole('checkbox', { name: 'main.s.orders', exact: true }).check();
    await data.getByRole('checkbox', { name: 'main.s.returns', exact: true }).check();
    await until(async () => !(await next(dialog).isDisabled()), 'Next is on once tables are ticked', 15000);
    await openSettings(dialog); // REQ-600: Classify..Advanced, then the closed Advanced step's Settings tab
    await dialog.getByRole('button', { name: /Focus on part of your data/ }).click(); await dialog.getByRole('radio', { name: /Set filters by hand/ }).click(); // REQ-612 G2: by hand shows the column search
    await dialog.getByRole('searchbox', { name: 'Search column names' }).fill('brand_name');
    const row = dialog.locator('[data-column-hit="brand_name"][data-scope-row="main.s.orders"]');
    await row.waitFor({ timeout: 15000 });
    await row.getByRole('button', { name: 'Row filter on brand_name in orders' }).click();
    await dialog.locator('[data-scope-value="Northwind"]').click();
    await dialog.getByRole('button', { name: 'Add filter' }).click();
    await row.getByRole('button', { name: 'Load groups on brand_name in orders' }).click();
    await dialog.locator('[data-row-groups="brand_name"] [data-group-value="Northwind"]').check();
    await dialog.getByRole('button', { name: /Name the use cases for/ }).click(); // REQ-612 G9': its own Advanced row, no tick box
    await dialog.getByRole('textbox', { name: 'Use case label', exact: true }).fill('Walk label');
    const text = await dialog.innerText();
    // REQ-606: the side card that listed them is gone; the filter shows in the Data Management panel and the label stays in its field
    assert.match(text, /brand_name:? is Northwind/, 'the dialog lists the row filter');
    assert.equal(await dialog.getByRole('textbox', { name: 'Use case label', exact: true }).inputValue(), 'Walk label', 'the use case label is kept');
    assert.doesNotMatch(text, /main\.s\.orders, main\.s\.returns/, 'REQ-606: no comma list of table names (T-606-05)');
  } finally { await ui.close(); }
});

// c27 sw1b walks (REQ-642, 643, 644, 649): one catalog alpha with one schema and two tables, on both data choices.
const TWO = [['alpha', 's', ['orders', 'customers']]];
const mountTwo = withFind((app) => {
  app.get('/api/catalogs', (_req, res) => res.json({ catalogs: [{ name: 'alpha', readable: true, inspire_readable: true }], truncated: false }));
  app.get('/api/catalogs/alpha/schemas', (_req, res) => res.json({ schemas: [{ name: 's', full_name: 'alpha.s', readable: true, inspire_readable: true }] }));
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'alpha', schemas: 1, tables: 2 }] }));
  app.post('/api/relationships', (_req, res) => res.json({ suggestions: [{ from: { table: 'alpha.s.orders', column: 'customer_id' }, to: { table: 'alpha.s.customers', column: 'customer_id' }, source: 'declared key' }], metric_views: [] }));
}, TWO);
const openWizard = async (kind) => {
  const ui = await openUi('choose', EMPTY, '', { mount: mountTwo, init });
  const reads = [];
  ui.page.on('request', (r) => { const u = new URL(r.url()); if (u.pathname.startsWith('/api/')) reads.push(`${r.method()} ${u.pathname}`); });
  await ui.page.locator('[data-start-new]').first().click();
  const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
  await dialog.waitFor({ timeout: 15000 });
  const data = dialog.locator('[data-wiz-step="data"]');
  const name = dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division');
  const path = dialog.locator('[data-wiz-path="discover"]');
  for (let i = 0; i < 6 && !(await data.isVisible()); i++) { if (await name.count()) await name.fill('Example Co'); if (await path.isVisible()) await path.click(); await next(dialog).click(); }
  await dialog.locator(`[data-wiz-kind="${kind}"]`).click();
  if (kind === 'choose') await data.getByRole('checkbox', { name: 'alpha', exact: true }).check();
  await until(async () => !(await next(dialog).isDisabled()), `${kind}: Next is on at the Data step`, 15000);
  return { ui, dialog, reads };
};
// The shape of a step: every element's tag and data-* attribute names, in order (text and counts left out).
const shapeOf = (dialog) => dialog.locator('[data-wiz-heading]').evaluate((h) => {
  const body = h.closest('[data-start-wizard]') || document.body;
  const steps = [...body.querySelectorAll('[data-wiz-step]')].filter((el) => !el.closest('[hidden]'));
  return steps.map((el) => [el, ...el.querySelectorAll('*')].map((n) => `${n.tagName}[${[...n.attributes].map((a) => a.name).filter((a) => a.startsWith('data-') && a !== 'data-wiz-kind-icon').sort().join(',')}]`).join(' ')).join('\n');
});

test('REQ-644: the catalog list and the scope counts are read once per wizard, however often the person goes Back and Next (must-fail on f5a780647)', async () => {
  for (const kind of ['choose', 'find']) {
    const { ui, dialog, reads } = await openWizard(kind);
    try {
      for (let i = 0; i < 2; i += 1) {
        await next(dialog).click();
        await dialog.locator('[data-wiz-step="tree"]').waitFor({ timeout: 15000 });
        await dialog.getByRole('button', { name: 'Back', exact: true }).click();
        await dialog.locator('[data-wiz-step="data"]').waitFor({ timeout: 15000 });
      }
      const n = (what) => reads.filter((r) => r === what).length;
      assert.equal(n('GET /api/catalogs'), 1, `${kind}: one catalog list read, got ${n('GET /api/catalogs')}`);
      assert.ok(n('GET /api/inspire/scope/counts') <= 1, `${kind}: at most one scope count read, got ${n('GET /api/inspire/scope/counts')}`);
    } finally { await ui.close(); }
  }
});

test('REQ-643: Let Inspire find suitable data runs end to end: Classify, Links (with its link), Filters, Domains, Review, one launch with the tables (must-fail on f5a780647)', async () => {
  const { ui, dialog } = await openWizard('find');
  try {
    await next(dialog).click();
    await dialog.locator('[data-wiz-step="tree"]').waitFor({ timeout: 15000 });
    await until(async () => !(await next(dialog).isDisabled()), 'Classify finishes', 15000);
    await next(dialog).click();
    const links = dialog.locator('[data-wiz-step="links"]');
    await until(async () => (await links.locator('[data-wiz-link]').count()) === 1, 'find path: Links lists the declared link', 15000);
    await next(dialog).click();
    await dialog.locator('[data-wiz-step="filters"]').waitFor({ timeout: 15000 });
    await toReview(dialog);
    await dialog.locator('[data-wiz-start]').click();
    await until(async () => (await ui.page.evaluate(() => window.__launchCalls.length)) === 1, 'find path: one run was sent', 20000);
    const call = await ui.page.evaluate(() => window.__launchCalls[0]);
    assert.deepEqual([...call.runs[0].plan.core_tables].sort(), ['alpha.s.customers', 'alpha.s.orders']);
    assert.equal(call.options.joins.filter((j) => !j.removed).length, 1, 'the link found on Links goes to the launch');
  } finally { await ui.close(); }
});

test('REQ-649: after the table choice both paths show the same steps with the same component tree (must-fail on f5a780647)', async () => {
  const shapes = {};
  for (const kind of ['choose', 'find']) {
    const { ui, dialog } = await openWizard(kind);
    try {
      const got = [];
      const pills = await dialog.getByRole('list', { name: 'Steps' }).getByRole('listitem').allInnerTexts();
      got.push(`pills ${pills.map((p) => p.replace(/^\d+\.\s*/, '').trim()).join('|')}`);
      for (let i = 0; i < 8 && !(await dialog.locator('[data-wiz-start]').isVisible()); i += 1) {
        await until(async () => !(await next(dialog).isDisabled()), 'Next unlocks', 15000);
        await next(dialog).click();
        await dialog.locator('[data-wiz-heading]').waitFor();
        await until(async () => (await dialog.locator('[role="progressbar"]:visible').count()) === 0, 'the step settles', 15000);
        await until(async () => (await dialog.locator('[data-wiz-start]').isVisible()) || !(await next(dialog).isDisabled()), 'the step reports ready (a step that loads on mount shows its busy note until then)', 15000);
        // a step that is still drawing (the one before it leaving, late rows) shows a different tree a moment later: take the tree once two reads 200 ms apart agree
        let tree = await shapeOf(dialog);
        await until(async () => { const again = await shapeOf(dialog); const same = again === tree; tree = again; if (!same) await ui.page.waitForTimeout(200); return same; }, 'the step stops redrawing', 15000);
        got.push(`${await dialog.locator('[data-wiz-heading]').innerText()}\n${tree}`);
      }
      shapes[kind] = got;
    } finally { await ui.close(); }
  }
  assert.ok(shapes.find.some((s) => /^Filters/.test(s)), 'REQ-642: the Filters step is on the find path');
  assert.equal(shapes.find.length, shapes.choose.length, 'the same number of steps');
  shapes.find.forEach((s, i) => assert.equal(s, shapes.choose[i], `step ${i}: the same component tree on both paths`));
});

test('REQ-642: the wizard has a Filters step after Links that holds the data filters (column search, row filters) on both paths (must-fail on f5a780647)', async () => {
  for (const kind of ['choose', 'find']) {
    const { ui, dialog } = await openWizard(kind);
    try {
      const pills = (await dialog.getByRole('list', { name: 'Steps' }).getByRole('listitem').allInnerTexts()).map((p) => p.replace(/^\d+\.\s*/, '').trim());
      assert.deepEqual(pills.slice(pills.indexOf('Links'), pills.indexOf('Links') + 3), ['Links', 'Filters', 'Domains'], `${kind}: Filters sits between Links and Domains`);
      await openSettings(dialog);
      const step = dialog.locator('[data-wiz-step="filters"]');
      await step.getByRole('button', { name: /Focus on part of your data/ }).click();
      await step.getByRole('radio', { name: /Set filters by hand/ }).click();
      await step.locator('[data-data-management]').waitFor({ timeout: 15000 });
      assert.ok(await step.getByPlaceholder(/column/i).count() > 0, `${kind}: the column search shows on the Filters step`);
    } finally { await ui.close(); }
  }
});
