// d1 (REQ-587 W1-W3, W8 entry, Match entry): the guided wizard shell. T-587-UI-01, 02, 03, 08 (UI half), 11 (entry half).
// Written by the d1 builder before the code; never edited after the test commit. Steps W4-W7 are loaded by name from
// components/startWizard/{ClassifyTreeStep,LinksStep,DomainsStep,RunsPlanStep}.jsx and show "coming in this build" while a file is missing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [], catalogs: ['main', 'sales', 'sandbox'] };
const COUNTS = { main: { schemas: 10, tables: 100 }, sales: { schemas: 20, tables: 2000 }, sandbox: { schemas: 3, tables: 30 } };
const errors = (ui) => ui.pageErrors.filter((line) => !/status of 40[13]|status of 404/.test(line));
const next = (dialog) => dialog.getByRole('button', { name: 'Next', exact: true });
const LABELS = ['Start', 'Data', 'Classify', 'Links', 'Filters', 'Domains', 'Review & start']; // REQ-642: Filters sits after Links
const calls = [];
const mount = (app) => app.get('/api/inspire/scope/counts', (req, res) => {
  calls.push(req.query);
  res.json({ catalogs: Object.entries(COUNTS).map(([name, c]) => ({ name, ...c })) });
});
// RC0-2-03: the Runs step blocks an empty plan, so the find path's classifier and domain answers give the plan one table and one run.
const TREE = { catalogs: [{ fqn: 'main', level: 'catalog', in: true, reason: '', children: [{ fqn: 'main.s', level: 'schema', in: true, reason: '', children: [{ fqn: 'main.s.orders', level: 'table', in: true, reason: '', comment: '', children: [] }] }] }] };
const mountFind = (app) => {
  mount(app);
  app.post('/api/inspire/scope/classify', (req, res) => res.json(TREE));
  app.post('/api/inspire/domains/propose', (req, res) => res.json({ domains: [{ name: 'Sales', tables: ['main.s.orders'], subdomains: [] }] }));
};
// REQ-600: the choose path also classifies, so every walk to Start answers the classifier and the domains.
const withFind = (fn) => (app) => { fn(app); app.post('/api/inspire/scope/classify', (req, res) => res.json(TREE)); app.post('/api/inspire/domains/propose', (req, res) => res.json({ domains: [{ name: 'Sales', tables: ['main.s.orders'], subdomains: [] }] })); };
// The run plan client is d6's file; the page reads a test double from window while that file is missing or to observe the call.
const init = (page) => page.addInitScript(() => {
  window.__launchCalls = [];
  window.__INSPIRE_RUN_PLAN_CLIENT__ = { launchPlan: async (runs, options) => { window.__launchCalls.push({ runs, options }); return { runs: [{ session_id: '7', run_id: '99' }] }; } };
});
async function openWizard(withMount = mount) {
  const ui = await openUi('choose', EMPTY, '', { mount: withMount, init });
  await ui.page.locator('[data-start-new]').first().click();
  const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
  await dialog.waitFor({ timeout: 15000 });
  return { ui, dialog };
}
const pillsOf = async (dialog) => (await dialog.locator('ol[aria-label="Steps"] li').allInnerTexts()).map((t) => t.replace(/^\s*\d+\.\s*/, '').replace(/\s+/g, ' ').trim());
// REQ-606: six steps. The business name sits on Start; the find|choose choice sits on the Data step (c19_ux_iface.md nav rule: click [data-wiz-kind=X], press Next until the target shows).
async function toStart(dialog, path = 'discover') {
  await dialog.locator(`[data-wiz-path="${path}"]`).click();
  await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
}
async function toData(dialog, kind) {
  await toStart(dialog);
  await next(dialog).click();
  const data = dialog.locator('[data-wiz-step="data"]');
  await data.waitFor();
  await data.locator(`[data-wiz-kind="${kind}"]`).click();
  return data;
}
async function pickMain(dialog) {
  await dialog.locator('[data-wiz-step="data"]').getByRole('checkbox', { name: 'main', exact: true }).check({ timeout: 15000 });
  await until(async () => !(await next(dialog).isDisabled()), 'Next on', 15000);
}
// Presses Next from the current step until the Review & start step shows.
async function toReviewStep(dialog) {
  const review = dialog.locator('[data-wiz-step="review"]');
  for (let i = 0; i < 6 && !(await review.count()); i += 1) {
    await until(async () => !(await next(dialog).isDisabled()), 'Next on', 20000);
    await next(dialog).click();
    await until(async () => (await review.count()) > 0 || (await next(dialog).count()) > 0, 'the next step shows', 20000);
  }
  await review.waitFor({ timeout: 20000 });
}

test('T-587-UI-01: W1 asks one question with two options; Next waits for a pick; Cancel closes', async () => {
  const { ui, dialog } = await openWizard();
  try {
    const step = dialog.locator('[data-wiz-step="start"]');
    const options = await step.locator('[data-wiz-path]').allInnerTexts();
    assert.equal(options.length, 2);
    assert.match(options[0], /Discover use cases from data/);
    assert.match(options[1], /Match use cases to existing data/);
    assert.equal(await next(dialog).isDisabled(), true, 'Next is off with no pick');
    await step.locator('[data-wiz-path="discover"]').click();
    assert.equal(await next(dialog).isDisabled(), true, 'REQ-606: Start also asks the business name, so Next waits for it');
    await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
    assert.equal(await next(dialog).isDisabled(), false);
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
    await dialog.waitFor({ state: 'detached', timeout: 5000 });
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('T-587-UI-02: the Data step offers find or choose; choose differs only by its grid (REQ-606: one step, a segmented choice)', async () => {
  const { ui, dialog } = await openWizard(mountFind);
  try {
    await toStart(dialog);
    await next(dialog).click();
    const data = dialog.locator('[data-wiz-step="data"]');
    await data.waitFor();
    assert.match(await data.locator('[data-wiz-kind="find"]').innerText(), /find suitable data/i);
    assert.match(await data.locator('[data-wiz-kind="choose"]').innerText(), /choose/i);
    await data.locator('[data-wiz-kind="choose"]').click();
    assert.deepEqual(await pillsOf(dialog), LABELS);
    await data.getByRole('checkbox', { name: 'main', exact: true }).waitFor({ timeout: 15000 });
    assert.equal(await data.locator('[data-wiz-scope-counts]').count(), 0, 'the choose flow shows the grid, not the scope');
    await data.locator('[data-wiz-kind="find"]').click();
    assert.deepEqual(await pillsOf(dialog), LABELS, 'the stepper never changes length');
    await data.locator('[data-wiz-scope-counts]').waitFor();
    assert.equal(await data.getByRole('checkbox', { name: 'main', exact: true }).count(), 0);
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

// REQ-600 (T-600-01), REQ-606: both data choices end in the same Classify, Links, Domains, Review & start steps; More settings (Goals, Settings) is closed and opt-in.
test('T-600-01: Let me choose and Let Inspire decide share Classify, Links, Domains, Review & start; goals and settings sit in the closed More settings', async () => {
  for (const kind of ['find', 'choose']) {
    const { ui, dialog } = await openWizard(mountFind);
    try {
      const data = await toData(dialog, kind);
      if (kind === 'choose') await pickMain(dialog);
      else await data.locator('[data-wiz-scope-counts]').waitFor();
      for (const id of ['tree', 'links', 'filters', 'domains', 'review']) {
        await until(async () => !(await next(dialog).isDisabled()) || (await dialog.locator('[data-wiz-start]').count()) > 0, 'Next on', 20000);
        if (id !== 'review' || !(await dialog.locator('[data-wiz-step="review"]').count())) await next(dialog).click();
        await dialog.locator(`[data-wiz-step="${id}"]`).first().waitFor();
        for (const gone of ['goals', 'settings', 'advanced']) assert.equal(await dialog.locator(`[data-wiz-step="${gone}"]`).count(), 0, `no ${gone} step in the happy path`);
        assert.deepEqual(await pillsOf(dialog), LABELS, 'no Runs or Advanced step in the stepper; the runs list lives inside Review & start');
      }
      assert.equal(await dialog.locator('details[data-wiz-advanced]').evaluate((el) => el.open), false, `${kind}: More settings is closed by default`);
      assert.equal(await dialog.locator('[data-wiz-start]').isDisabled(), false, 'More settings is never required');
      await dialog.locator('[data-wiz-start]').click();
      await until(async () => (await ui.page.evaluate(() => window.__launchCalls.length)) === 1, 'Start launches the plan');
      assert.deepEqual(errors(ui), []);
    } finally { await ui.close(); }
  }
});

// REQ-603 (T-603-01): Links read starts when Classify finishes, on both paths, without opening the Links step.
test('T-603-01: finishing Classify starts the Links read without a click, on both paths', async () => {
  for (const kind of ['find', 'choose']) {
    let reads = 0;
    const two = JSON.parse(JSON.stringify(TREE));
    two.catalogs[0].children[0].children.push({ fqn: 'main.s.items', level: 'table', in: true, reason: '', comment: '', children: [] });
    const mountLinks = (app) => {
      mount(app);
      app.post('/api/inspire/scope/classify', (req, res) => res.json(two));
      app.post('/api/inspire/domains/propose', (req, res) => res.json({ domains: [] }));
      app.post('/api/relationships', (req, res) => { reads += 1; res.json({ suggestions: [] }); });
    };
    const { ui, dialog } = await openWizard(mountLinks);
    try {
      await toData(dialog, kind);
      if (kind === 'choose') await dialog.locator('[data-wiz-step="data"]').getByRole('checkbox', { name: 'main', exact: true }).check();
      await until(async () => !(await next(dialog).isDisabled()), 'Next on', 15000);
      await next(dialog).click();
      await dialog.locator('[data-wiz-step="tree"]').waitFor();
      await until(() => reads > 0, `${kind}: the links were read while the person is still on Classify`, 10000);
      assert.deepEqual(errors(ui), []);
    } finally { await ui.close(); }
  }
});

test('T-587-UI-03: the find side of the Data step defaults to the whole Unity Catalog with live counts; Advanced is closed and lists the catalogs; untick one', async () => {
  calls.length = 0;
  const { ui, dialog } = await openWizard();
  try {
    const scope = await toData(dialog, 'find');
    await scope.getByText('The whole Unity Catalog').waitFor();
    await until(async () => /3 catalogs, 33 schemas, 2,130 tables/.test(await scope.innerText()), 'the live counts show');
    assert.match(await scope.innerText(), /names and comments only, not data rows/i);
    assert.equal(await scope.locator('[data-wiz-scope-catalog]').count(), 0, 'no catalog list before Advanced');
    assert.equal(await scope.getByRole('radio', { name: /The whole Unity Catalog/ }).getAttribute('aria-checked'), 'true', 'the whole catalog is the default'); // docs#11
    await scope.getByRole('radio', { name: /Choose catalogs/ }).click();
    const names = await scope.locator('[data-wiz-scope-catalog]').evaluateAll((els) => els.map((el) => el.getAttribute('data-wiz-scope-catalog')));
    assert.deepEqual(names, ['main', 'sales', 'sandbox'], 'every readable catalog is listed');
    await scope.locator('[data-wiz-scope-catalog="sandbox"] input').uncheck();
    await until(async () => /2 catalogs, 30 schemas, 2,100 tables/.test(await scope.innerText()), 'the counts follow the unticked catalog');
    assert.equal(await next(dialog).innerText(), 'Next', 'the find side ends with Next (REQ-606: no own "Find suitable for me" button)');
    await until(async () => !(await next(dialog).isDisabled()), 'Next on');
    await next(dialog).click();
    await dialog.locator('[data-wiz-step="tree"]').waitFor();
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('T-587-UI-08 (UI half): Classify, Links, Domains are real steps, Review & start holds every launch option in a closed More settings, Start calls launchPlan', async () => {
  // REQ-606: the W4-W7 "coming in this build" placeholders and the separate Runs / Advanced steps are gone; the runs list lives inside Review & start.
  // REQ-600: the launch options the choose path sends; the find path must send the same set (both end in the same steps)
  const choose = await (async () => {
    const { ui, dialog } = await openWizard(mountFind);
    try {
      await toData(dialog, 'choose');
      await pickMain(dialog);
      await toReviewStep(dialog);
      await dialog.locator('[data-wiz-start]').click();
      await until(async () => (await ui.page.evaluate(() => window.__launchCalls.length)) === 1, 'the choose flow launched');
      return Object.keys((await ui.page.evaluate(() => window.__launchCalls[0])).options.params);
    } finally { await ui.close(); }
  })();
  const { ui, dialog } = await openWizard(mountFind);
  try {
    const scope = await toData(dialog, 'find');
    await scope.locator('[data-wiz-scope-counts]').waitFor();
    for (const id of ['tree', 'links', 'filters', 'domains']) {
      await until(async () => !(await next(dialog).isDisabled()), 'Next on', 20000);
      await next(dialog).click();
      const step = dialog.locator(`[data-wiz-step="${id}"]`);
      await step.waitFor();
      assert.equal(await step.getByText('coming in this build').count(), 0, `${id} is a real step`);
    }
    await until(async () => !(await next(dialog).isDisabled()), 'Next on', 20000);
    await next(dialog).click();
    const w8 = dialog.locator('[data-wiz-step="review"]');
    await w8.waitFor();
    assert.equal(await w8.locator('[data-run-row]').count(), 1, 'the runs list sits inside Review & start');
    const adv = w8.locator('details[data-wiz-advanced]');
    assert.equal(await adv.evaluate((el) => el.open), false, 'More settings is collapsed');
    await adv.locator('summary').click();
    await adv.getByText('Generation instructions', { exact: false }).first().waitFor({ timeout: 10000 });
    await adv.getByRole('button', { name: 'Settings', exact: true }).click();
    await adv.getByText('Discovery type', { exact: false }).first().waitFor();
    await adv.locator('[data-wiz-more-settings]').click();
    await dialog.locator('[data-wiz-start]').click();
    await until(async () => (await ui.page.evaluate(() => window.__launchCalls.length)) === 1, 'Start calls launchPlan once');
    const call = await ui.page.evaluate(() => window.__launchCalls[0]);
    const sent = Object.keys(call.options.params).sort();
    const today = choose.sort();
    assert.deepEqual(sent, today, 'the launch options reachable from Review & start equal the choose path\'s set (REQ-600: one flow)');
    assert.equal(call.options.businessName, 'Example Co');
    // RC3-W2b-01: the server reads runs as [{ selected, plan }] (ticked and unticked); bare plans answer 400 and no run starts.
    assert.ok(call.runs.length > 0 && call.runs.every((r) => typeof r.selected === 'boolean' && r.plan && r.plan.plan_id), `launchPlan gets every planned run as { selected, plan }: ${JSON.stringify(call.runs).slice(0, 200)}`);
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('T-587-UI-11 (entry half): Match goes to Your use cases (paste, "N use cases read"), then the same Data to Review steps', async () => {
  const { ui, dialog } = await openWizard();
  try {
    await toStart(dialog, 'match');
    assert.deepEqual(await pillsOf(dialog), ['Start', 'Your use cases', ...LABELS.slice(1)]);
    await next(dialog).click();
    const step = dialog.locator('[data-wiz-step="usecases"]');
    await step.waitFor();
    assert.equal(await step.getByPlaceholder(BUSINESS).count(), 0, 'REQ-606: the business name is on Start only');
    await step.locator('textarea').fill('Cut late deliveries: shorten last mile\nSpot duplicate invoices: flag repeats\nPredict churn: find who will leave');
    await until(async () => /3 use cases read/.test(await step.innerText()), '"3 use cases read" shows');
    await next(dialog).click();
    await dialog.locator('[data-wiz-step="data"]').waitFor();
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

// REQ-589 RC0-1-02: the launch endpoint answers { session_id, runs: [{ plan_id, status, job_run_id }] }; Start must hand that session and run to the shell, which opens the Monitor.
test('RC0-1-02: Start passes the launch answer\'s session and job run id to the shell', async () => {
  const served = (page) => page.addInitScript(() => {
    window.__INSPIRE_RUN_PLAN_CLIENT__ = { launchPlan: async () => ({ session_id: '7', runs: [{ plan_id: 'p1', status: 'running', job_run_id: 99 }] }) };
  });
  const ui = await openUi('choose', EMPTY, '', { mount: mountFind, init: served });
  const { page } = ui;
  try {
    await page.locator('[data-start-new]').first().click();
    const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.waitFor({ timeout: 15000 });
    await toData(dialog, 'find');
    await toReviewStep(dialog);
    await dialog.locator('[data-wiz-start]').click();
    await until(async () => (await page.locator('output[aria-label="Launched"]').innerText()) === '7:99', 'the shell is told session 7, run 99');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('RC1-W2-02/03/06: Scope has Clear all and Select all, the heading follows the choice, a long catalog name truncates', async () => {
  const LONG = 'a_very_long_catalog_name_'.repeat(6);
  const many = (app) => app.get('/api/inspire/scope/counts', (req, res) => res.json({ catalogs: ['main', 'sales', 'sandbox', LONG].map((name) => ({ name, schemas: 1, tables: 1 })) }));
  const { ui, dialog } = await openWizard(many);
  try {
    const scope = await toData(dialog, 'find');
    await scope.getByText('The whole Unity Catalog').waitFor();
    await scope.getByRole('radio', { name: /Choose catalogs/ }).click(); // docs#11
    const row = scope.locator(`[data-wiz-scope-catalog="${LONG}"]`);
    const fit = await row.evaluate((el) => { const s = el.querySelector('span'); return { overflow: s.scrollWidth > s.clientWidth, inside: s.getBoundingClientRect().right <= el.getBoundingClientRect().right + 1, title: s.getAttribute('title') }; });
    assert.equal(fit.inside, true, 'the name stays inside its row');
    assert.equal(fit.title, LONG, 'the full name is the tooltip');
    await scope.getByRole('button', { name: 'Clear all' }).click();
    assert.equal(await scope.locator('[data-wiz-scope-catalog] input:checked').count(), 0);
    await scope.locator('[data-wiz-scope-catalog="main"] input').check();
    // docs#11: the scope cards carry the choice (no separate heading)
    assert.equal(await scope.getByRole('radio', { name: /Choose catalogs/ }).getAttribute('aria-checked'), 'true', 'the card names the choice');
    assert.equal(await scope.getByRole('radio', { name: /The whole Unity Catalog/ }).getAttribute('aria-checked'), 'false');
    await scope.getByRole('button', { name: 'Select all' }).click();
    await scope.getByText(/All catalogs|\d+ catalogs?/).first().waitFor();
  } finally { await ui.close(); }
});

// RC1-W1-03: Start discovery never closes the wizard without a run. A check that answers permissions or an error keeps the wizard open with the reason.
const startChoose = async (ui, check) => {
  const { page } = ui;
  // REQ-600: the choose path launches through launchPlan like the find path, so the refusal comes from the plan client, not from /api/run/check.
  await page.evaluate((text) => { window.__INSPIRE_RUN_PLAN_CLIENT__.launchPlan = async () => { throw new Error(text); }; }, check);
  await page.locator('[data-start-new]').first().click();
  const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
  await dialog.waitFor({ timeout: 15000 });
  // REQ-606: the business name sits on Start; Data, Classify, Links, Domains and Review & start follow it.
  await toData(dialog, 'choose');
  await pickMain(dialog);
  await toReviewStep(dialog);
  await dialog.locator('[data-wiz-start]').click();
  return dialog;
};
const GRANT = [{ principal: 'Example Co users', why: 'Read the tables', statements: ['GRANT SELECT ON CATALOG main TO `users`'] }];
for (const [name, answer, shown] of [
  ['permissions', { status: 200, json: { permissions: GRANT, warnings: [] } }, /GRANT SELECT ON CATALOG main/],
  ['a 500 error', { status: 500, json: { error: 'The launch check failed inside the App' } }, /The launch check failed inside the App/],
]) {
  test(`RC1-W1-03: a check that answers ${name} keeps the wizard open and shows it, and no run starts`, async () => {
    const ui = await openUi('choose', EMPTY, '', { mount: withFind(mount), init });
    try {
      const dialog = await startChoose(ui, answer.json.error || answer.json.permissions.flatMap((p) => p.statements).join('; '));
      const seen = ui.page.getByText(shown).locator('visible=true').first(); // a hidden copy of the grant text sits in the launch form
      await seen.waitFor({ state: 'visible', timeout: 15000 });
      // the text is on top: the person can read it, nothing (the wizard scrim included) covers it
      const covered = await seen.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return !(top && (el === top || el.contains(top) || top.contains(el)));
      });
      assert.equal(covered, false, 'the reason is not hidden behind another dialog');
      assert.equal(ui.made.launches.length, 0, 'no run was sent');
      assert.equal(await dialog.count(), 1, 'the wizard is still open');
      assert.equal(await dialog.locator('[data-wiz-start]').isDisabled(), false, 'Start is usable again');
    } finally { await ui.close(); }
  });
}

test('RC2-W1-03: once every table is labelled the footer names the next phase instead of repeating "6 of 6" (must-fail on the base)', async () => {
  const hang = (app) => {
    mount(app);
    app.get('/api/inspire/labels/progress', (req, res) => res.json({ done: 6, total: 6 }));
    app.post('/api/run', () => {});
  };
  const { ui, dialog } = await openWizard(withFind(hang));
  try {
    await toData(dialog, 'choose');
    await pickMain(dialog);
    await toReviewStep(dialog);
    await ui.page.evaluate(() => { window.__INSPIRE_RUN_PLAN_CLIENT__.launchPlan = () => new Promise(() => {}); }); // REQ-600: the one launch is launchPlan
    await dialog.locator('[data-wiz-start]').click();
    const status =dialog.locator('[data-wiz-label-progress]');
    await status.waitFor({ timeout: 15000 });
    assert.equal(await status.getAttribute('role'), 'status');
    assert.match(await status.innerText(), /Creating the run/);
    assert.equal(await status.getByRole('progressbar').count(), 1, 'REQ-602: a bar, no fixed duration');
    assert.doesNotMatch(await status.innerText(), /minute|6 of 6/);
  } finally { await ui.close(); }
});

// RC3 wizard lane: one helper opens the Data step on the choose side (business name already given on Start).
async function toReview(mountFn) {
  const { ui, dialog } = await openWizard(withFind(mountFn));
  await toData(dialog, 'choose');
  return { ui, dialog };
}

test('RC3-W1b-07: the Business Name input has an accessible name (must-fail on the base)', async () => {
  const { ui, dialog } = await openWizard(mount);
  try {
    await dialog.locator('[data-wiz-path="discover"]').click();
    assert.equal(await dialog.locator('[data-wiz-step="start"]').getByRole('textbox', { name: /Business Name/ }).count(), 1, 'REQ-606: the name sits on Start');
  } finally { await ui.close(); }
});

test('RC3-W2b-04 / RC3-W1b-05: the Review Data row shows the table count, and a catalog keeps its access state when Data is reopened (must-fail on the base)', async () => {
  let first = 0;
  const flaky = (app) => {
    mount(app);
    // the answer changes 3 s after the first read, like a probe that answers differently on a later look
    app.get('/api/catalogs', (req, res) => { first = first || Date.now(); res.json({ catalogs: [{ name: 'main', readable: true, inspire_readable: Date.now() - first < 3000 }], truncated: false }); });
  };
  const { ui, dialog } = await toReview(flaky);
  try {
    await pickMain(dialog);
    await new Promise((r) => setTimeout(r, 3500));
    await dialog.getByRole('button', { name: 'Back', exact: true }).click();
    await dialog.locator('[data-wiz-step="start"]').waitFor();
    await next(dialog).click();
    const row = dialog.locator('tr[data-grid-row="main"]');
    await row.waitFor({ timeout: 15000 });
    assert.match(await row.innerText(), /Accessible/, 'the second look at the catalogs does not flip the answer');
    // REQ-606 supersedes the side card chips: the count shows in the Data step's selection bar while the step is open.
    await until(async () => /100 tables/.test(await dialog.locator('[data-wiz-selection-counts]').innerText()), 'the Data step shows "100 tables"');
  } finally { await ui.close(); }
});

test('RC5-597-04: the Data step shows the same run check as Review, so a catalog is not ticked as accessible and refused later (must-fail on the base)', async () => {
  const refuse = (app) => { app.post('/api/run/check', (req, res) => res.json({ error: 'You can no longer read 2 tables of this scope, so the run did not start.\n- main.s.a (owner: o@x.com)' })); mount(app); };
  const { ui, dialog } = await toReview(refuse);
  try {
    await pickMain(dialog);
    const line = dialog.locator('[data-wiz-step="data"] ~ [data-wiz-check], [data-wiz-check]').first();
    await line.waitFor({ timeout: 15000 });
    assert.match(await line.innerText(), /You can no longer read 2 tables[\s\S]*- main\.s\.a \(owner: o@x\.com\)/);
    assert.equal(await dialog.locator('[data-wiz-step="tree"]').count(), 0, 'still on the Data step');
  } finally { await ui.close(); }
});

test('REQ-1285: a 403 run check that carries grants opens Permission Required over the wizard and leaves Next on; one without grants shows its refusal inline', async () => {
  let grants = true;
  const refuse = (app) => { app.post('/api/run/check', (req, res) => res.status(403).json({ error: 'You cannot read 1 table of this scope, so the run did not start.', ...(grants ? { permissions: [{ statements: [], principal: 'inspire-sp', why: 'no read', instructions: [] }] } : {}) })); mount(app); };
  const { ui, dialog } = await toReview(refuse);
  try {
    await pickMain(dialog);
    await ui.page.locator('[data-permission-dialog]').waitFor({ timeout: 15000 });
    assert.equal(await next(dialog).isDisabled(), false, 'Next stays on after the refusal');
  } finally { await ui.close(); }
  grants = false;
  const second = await toReview(refuse);
  try {
    await pickMain(second.dialog);
    await second.dialog.locator('[data-wiz-check]').filter({ hasText: /You cannot read 1 table of this scope/ }).waitFor({ timeout: 15000 });
    assert.equal(await second.ui.page.locator('[data-permission-dialog]').count(), 0);
  } finally { await second.ui.close(); }
});

test('RC5-DIS-05: a pick that holds 0 tables shows why on Review and Start stays off (must-fail on the base)', async () => {
  const empty = (app) => {
    app.get('/api/inspire/scope/counts', (req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 0 }] }));
    mount(app);
  };
  const { ui, dialog } = await toReview(empty);
  try {
    await dialog.locator('[data-wiz-step="data"]').getByRole('checkbox', { name: 'main', exact: true }).check();
    await dialog.locator('[data-wiz-check]').filter({ hasText: /has no tables to discover/ }).waitFor({ timeout: 15000 });
    await until(async () => /0 tables/.test(await dialog.locator('[data-wiz-selection-counts]').innerText()), 'the selection bar says 0 tables', 15000);
    assert.equal(await next(dialog).isDisabled(), true, 'Next on the Data step waits for a pick that holds tables');
  } finally { await ui.close(); }
});

test('RC5-DIS-09: Review of a samples pick says value cannot be measured and shows the CREATE TABLE AS SELECT how-to; an owned catalog shows neither (must-fail on the base)', async () => {
  const withSamples = (app) => { mount(app); app.get('/api/catalogs', (req, res) => res.json({ catalogs: [{ name: 'main', readable: true, inspire_readable: true }, { name: 'samples', readable: true, inspire_readable: true }], truncated: false })); };
  const review = async (name) => {
    const { ui, dialog } = await toReview(withSamples);
    try {
      // REQ-600: no Review step; the notice sits under the Data step.
      await dialog.locator('[data-wiz-step="data"]').getByRole('checkbox', { name, exact: true }).check();
      await dialog.locator('[data-wiz-step="data"] input[aria-label="' + name + '"]').waitFor();
      await new Promise((r) => setTimeout(r, 1500)); // the notice shows at once for samples; give a wrongly shown one time to appear for the owned catalog
      return await dialog.innerText();
    } finally { await ui.close(); }
  };
  const text = await review('samples');
  assert.match(text, /Value cannot be measured on the sample data/);
  assert.match(text, /CREATE TABLE \.\.\. AS SELECT/);
  const own = await review('main');
  assert.doesNotMatch(own, /cannot be measured|CREATE TABLE/);
});

test('RC3-W2b-03 / RC3-W1b-06: within 1 s of pressing Start the footer says "Creating the run" with a progress bar, no duration (REQ-602 supersedes the "up to a minute" wording)', async () => {
  const hang = (app) => { mount(app); app.post('/api/run', () => {}); };
  const { ui, dialog } = await toReview(hang);
  try {
    await pickMain(dialog);
    await toReviewStep(dialog); // REQ-606: Classify, Links, Domains, Review & start
    await ui.page.evaluate(() => { window.__INSPIRE_RUN_PLAN_CLIENT__.launchPlan = () => new Promise(() => {}); }); // REQ-600: the one launch is launchPlan
    await dialog.locator('[data-wiz-start]').click();
    await dialog.locator('[data-wiz-label-progress]').waitFor({ timeout: 1000 });
    assert.match(await dialog.locator('[data-wiz-label-progress]').innerText(), /Creating the run/);
    assert.equal(await dialog.locator('[data-wiz-label-progress]').getByRole('progressbar').count(), 1);
  } finally { await ui.close(); }
});

test('RC3-W2b-06: the Review step shows the run check\'s warning before Start, not only after the run began (must-fail on the base)', async () => {
  const WARN = '100 source tables are in the built-in samples catalog and the App cannot read them right now: ask a workspace admin to let the App read the samples catalog';
  const { ui, dialog } = await toReview(mount);
  try {
    await ui.page.route('**/api/run/check', (route) => route.fulfill({ contentType: 'application/json', body: JSON.stringify({ permissions: [], warnings: [WARN] }) }));
    await pickMain(dialog);
    // REQ-600: no Review step; the warning shows on the Data step, before Start.
    const review = dialog.locator('[data-wiz-step="data"]').locator('..');
    await review.getByText(/the App cannot read them right now/).waitFor({ timeout: 5000 });
    assert.equal(ui.made.launches.length, 0, 'no run was sent to show it');
  } finally { await ui.close(); }
});
