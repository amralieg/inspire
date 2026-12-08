// REQ-593 L3 acceptance (W1, W2, P1-P6): the start wizard looks lively and wide, and the plan step is actionable. Written first; never edited after the test commit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { PLAN_STAGES, planFinding, ROUTES, WIZ_TITLE } from '../../src/lib/startWizard.js';
import * as startWizard from '../../src/lib/startWizard.js';
import { PLAN } from './c33WizFixtures.mjs';
import { DOMAINS, HUBS } from './d5RunPlannerFixtures.mjs';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [], catalogs: ['main'] };
const errors = (ui) => ui.pageErrors.filter((line) => !/status of 40[1348]/.test(line));
const next = (dialog) => dialog.getByRole('button', { name: /^(Next|Find suitable for me)$/ }); // the find-path Scope button carries its own name (RC5-APX-04)
const mount = (app) => app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 2, tables: 10 }] }));
// RC0-2-03: the Runs step blocks an empty plan, so the find path's classifier and domain answers give the plan one table and one run.
const TREE = { catalogs: [{ fqn: 'main', level: 'catalog', in: true, reason: '', children: [{ fqn: 'main.s', level: 'schema', in: true, reason: '', children: [{ fqn: 'main.s.orders', level: 'table', in: true, reason: '', comment: '', children: [] }, { fqn: 'main.s.items', level: 'table', in: true, reason: '', comment: '', children: [] }] }] }] };
const mountFind = (app) => {
  mount(app);
  app.post('/api/inspire/scope/classify', (_req, res) => res.json(TREE));
  app.post('/api/inspire/domains/propose', (_req, res) => res.json({ domains: [{ name: 'Sales', tables: ['main.s.orders', 'main.s.items'], subdomains: [] }] }));
};
const init = (page) => page.addInitScript(() => {
  window.__launchCalls = [];
  window.__INSPIRE_RUN_PLAN_CLIENT__ = { launchPlan: async (runs, options) => { window.__launchCalls.push({ runs, options }); return { runs: [{ session_id: '7', run_id: '99' }] }; } };
});
async function openWizard(withMount = mount) {
  const ui = await openUi('choose', EMPTY, '', { mount: withMount, init });
  await ui.page.setViewportSize({ width: 1280, height: 800 });
  await ui.page.locator('[data-start-new]').first().click();
  const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
  await dialog.waitFor({ timeout: 15000 });
  return { ui, dialog };
}
const draftOf = async (page) => JSON.parse(await page.locator('output[aria-label="Wizard draft"]').innerText());
const fin = (n) => `main.fin.t${String(n).padStart(2, '0')}`;
const EXTRA = [['main.misc.zeta', 'Zeta notes'], ['main.misc.alpha', 'Alpha scratch'], ['main.stage.mid', 'Middle staging'], ['main.stage.beta', 'Beta staging']];
const TABLES = [...DOMAINS[0].tables, ...EXTRA.map(([name]) => name)].map((name) => ({ name, comment: (EXTRA.find((e) => e[0] === name) || [])[1] || '' }));
const DRAFT = { path: 'discover', domains: DOMAINS, hubs: HUBS, tables: TABLES };
const openRuns = () => openUi('wizStep', {}, '&step=runsPlan', { init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, DRAFT) });
const runOf = (draft, domain) => draft.runPlan.runs.find((r) => r.domain === domain);

test('W2: at 1280x800 the wizard dialog is at least 1100px wide and the Business Name box at least 360px', async () => {
  const { ui, dialog } = await openWizard();
  try {
    const input = dialog.locator('[data-wiz-step="start"]').getByPlaceholder(BUSINESS);
    await input.waitFor();
    assert.ok((await dialog.boundingBox()).width >= 1100, 'dialog width');
    assert.ok((await input.boundingBox()).width >= 360, 'business name width');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('W1: every path choice of the start step shows an icon', async () => {
  const { ui, dialog } = await openWizard();
  try {
    await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
    await next(dialog).click();
    const cards = dialog.locator('[data-wiz-step="path"] [data-wiz-path]');
    assert.equal(await cards.count(), 2);
    for (let i = 0; i < 2; i += 1) assert.ok(await cards.nth(i).locator('svg').count() >= 1, `choice ${i} has an icon`);
  } finally { await ui.close(); }
});

test('P1: the plan step shows a staged progress with the current step named and a percent', async () => {
  let release;
  const gate = new Promise((resolve) => { release = resolve; });
  const mountSort = (app) => app.post(ROUTES.planSort, async (_req, res) => { await gate; res.json(PLAN); });
  const ui = await openUi('wizStep', {}, '&step=plan', { mount: mountSort, init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, { businessName: 'Example Co', dataChoice: 'find', catalogs: ['main'] }) });
  try {
    const step = ui.page.locator('[data-wiz-step="plan"]');
    await step.getByText(planFinding('Example Co')).waitFor({ timeout: 15000 });
    const bar = step.locator('[role="progressbar"]');
    assert.equal(await bar.count(), 1, 'a progress bar');
    const now = Number(await bar.getAttribute('aria-valuenow'));
    assert.ok(now >= 0 && now <= 100, 'a numeric value');
    assert.match(await step.innerText(), /\d+%/, 'a percent is shown');
    assert.ok(PLAN_STAGES.includes((await step.locator('[aria-current="step"]').innerText()).trim()), 'the current stage is named');
    assert.ok(await step.locator('li svg').count() >= PLAN_STAGES.length, 'each stage has an icon');
  } finally { release(); await ui.close(); }
});

test('P2: left-out tables are a searchable, sortable table and each can be included in any run', async () => {
  const ui = await openRuns();
  const { page } = ui;
  try {
    const left = page.locator('[data-left-out]');
    await left.waitFor({ timeout: 15000 });
    await left.getByRole('button', { name: 'View' }).click(); // docs#13: left-out collapses to a count with View
    const names = () => left.locator('[data-left-out-row]').evaluateAll((els) => els.map((el) => el.getAttribute('data-left-out-row')));
    assert.equal((await names()).length, 4);
    await left.getByRole('button', { name: 'Sort by Table', exact: true }).click();
    assert.deepEqual(await names(), ['main.misc.alpha', 'main.misc.zeta', 'main.stage.beta', 'main.stage.mid']);
    await left.getByRole('button', { name: 'Sort by Table', exact: true }).click();
    assert.deepEqual(await names(), ['main.stage.mid', 'main.stage.beta', 'main.misc.zeta', 'main.misc.alpha']);
    await left.getByRole('button', { name: 'Sort by Description', exact: true }).click();
    assert.equal((await names())[0], 'main.misc.alpha');
    await left.getByRole('searchbox').fill('staging');
    assert.deepEqual((await names()).sort(), ['main.stage.beta', 'main.stage.mid']);
    await left.getByRole('searchbox').fill('');
    const pick = left.locator('button[data-run-chip][aria-label^="Include main.misc.alpha in run"]'); // docs#12: one chip per run
    assert.equal(await pick.count(), 6, 'a chip per run');
    await pick.nth(2).click();
    await until(async () => (await names()).length === 3, 'the table left the left-out list');
    const draft = await draftOf(page);
    assert.equal(draft.runPlan.runs.filter((r) => r.plan.core_tables.includes('main.misc.alpha')).length, 1, 'it sits in exactly one run');
  } finally { await ui.close(); }
});

test('P3: a run expands to the same table, with Move to run and Exclude', async () => {
  const ui = await openRuns();
  const { page } = ui;
  try {
    const row = page.locator('[data-run-row="orders"]');
    await row.locator('summary').click();
    const rows = row.locator('[data-run-table-row]');
    assert.equal(await rows.count(), 24);
    assert.ok(await row.getByRole('searchbox').count() === 1 && await row.getByRole('button', { name: 'Sort by Table', exact: true }).count() === 1, 'same search and sort');
    const th = row.locator('th[scope="col"]', { hasText: 'Table' }); // A2-F#15: sort headers are named and show an icon before any click
    const sortBtn = row.getByRole('button', { name: 'Sort by Table' });
    assert.equal(await sortBtn.count(), 1, 'T-A2F15-01: header button named "Sort by Table"');
    assert.equal(await sortBtn.locator('svg').count(), 1, 'T-A2F15-01: an icon while unsorted');
    await sortBtn.click();
    assert.equal(await th.getAttribute('aria-sort'), 'ascending', 'T-A2F15-02');
    assert.equal(await sortBtn.locator('svg').count(), 1, 'T-A2F15-02: still one icon after a click');
    await row.locator('button[data-run-chip][aria-label^="Move main.ord.t01 to run"]').first().click(); // proposal#23: chips, not a select
    await until(async () => (await rows.count()) === 23, 'Move to run takes the table out of this run');
    await row.getByRole('button', { name: 'Exclude main.ord.t02' }).click();
    await until(async () => (await rows.count()) === 22, 'Exclude takes the table out of this run');
    const draft = await draftOf(page);
    assert.ok(!runOf(draft, 'Orders').plan.core_tables.includes('main.ord.t02'));
    await page.locator('[data-left-out]').getByRole('button', { name: 'View' }).click();
    assert.equal(await page.locator('[data-left-out-row="main.ord.t02"]').count(), 1, 'the excluded table is left out');
    assert.equal(draft.runPlan.runs.filter((r) => r.plan.core_tables.includes('main.ord.t01')).length, 1, 'the moved table sits in exactly one run');
  } finally { await ui.close(); }
});

// REQ-648 supersedes the top-2 preselect: every run starts Runs now, and each is switched by its checkbox.
test('P4: every run reads Runs now by default (REQ-648, REQ-830; supersede the REQ-587 top 2), and each is switched by its checkbox', async () => {
  const ui = await openRuns();
  const { page } = ui;
  try {
    const modes = () => page.locator('[data-run-mode]').allInnerTexts().then((l) => l.map((t) => t.trim()));
    const box = (i) => page.locator('[data-run-row]').nth(i).locator('input[type="checkbox"]');
    await page.locator('[data-run-mode]').first().waitFor({ timeout: 15000 });
    const start = await modes();
    assert.equal(start.length, 6);
    assert.equal(start.filter((m) => m === 'Runs now').length, 6, 'REQ-648, REQ-830: every run selected by default');
    await box(3).click();
    await until(async () => (await modes())[3] === 'Waits', 'unticking a run reads Waits');
    await box(3).click();
    await until(async () => (await modes())[3] === 'Runs now', 'ticking it again reads Runs now');
  } finally { await ui.close(); }
});

test('P5: the settings of the last step sit in a collapsed More settings (optional) section', async () => {
  const ui = await openUi('wizStep', {}, '&step=review', {});
  try {
    const adv = ui.page.locator('[data-wiz-step="review"] details[data-wiz-advanced]');
    await adv.waitFor({ timeout: 15000 });
    assert.equal((await adv.locator('summary').innerText()).trim(), 'More settings (optional)');
    assert.equal(await adv.evaluate((el) => el.open), false);
    assert.equal(await ui.page.getByText('Advanced settings').count(), 0);
  } finally { await ui.close(); }
});

test('P6 (T-593-P6-01): the primary button reads Run all 1 selected and the launch carries every run with its selected flag', async () => {
  const { ui, dialog } = await openWizard(mountFind);
  try {
    await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
    await next(dialog).click();
    await dialog.locator('[data-wiz-path="discover"]').click();
    await next(dialog).click();
    await dialog.locator('[data-wiz-kind="find"]').click();
    for (const id of ['tree', 'links', 'filters', 'domains', 'review']) {
      await until(async () => !(await next(dialog).isDisabled()), 'Next on', 20000);
      await next(dialog).click();
      await dialog.locator(`[data-wiz-step="${id}"]`).waitFor();
    }
    assert.match((await dialog.locator('[data-wiz-start]').innerText()).trim(), /^Run all 1 selected$/);
    assert.equal(await dialog.locator('[data-wiz-start]').isDisabled(), false, 'enabled on Review with 1 run ticked');
    const tick = dialog.locator('[data-run-row] input[type="checkbox"]').first();
    await tick.uncheck();
    assert.equal(await dialog.locator('[data-wiz-start]').isDisabled(), true, 'disabled with 0 runs ticked');
    await tick.check();
    assert.equal(await dialog.locator('[data-wiz-start]').isDisabled(), false, 'enabled again with 1 ticked');
  } finally { await ui.close(); }
  const plan = (id) => ({ plan_id: id });
  assert.equal(typeof startWizard.launchRunsOf, 'function', 'one helper builds the launch runs');
  assert.deepEqual(startWizard.launchRunsOf({ runs: [{ selected: true, plan: plan('a') }, { selected: false, plan: plan('b') }] }),
    [{ selected: true, plan: plan('a') }, { selected: false, plan: plan('b') }], 'deferred runs go to the plan store with selected false');
});
