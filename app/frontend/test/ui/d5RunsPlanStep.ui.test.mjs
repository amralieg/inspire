// d5 acceptance (REQ-587 W7, T-587-UI-07, T-587-UI-11 UI half): the Runs step. Written first; the builder may not edit this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { DOMAINS, HUBS, USE_CASES } from './d5RunPlannerFixtures.mjs';

test.after(closeBrowser);

const errors = (ui) => ui.pageErrors.filter((line) => !/status of (40[13]|500)/.test(line));
const open = (draft) => openUi('wizStep', {}, '&step=runsPlan', { init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, draft) });
const out = (page, name) => page.locator(`output[aria-label="${name}"]`).innerText();
const DISCOVER = { path: 'discover', domains: DOMAINS, hubs: HUBS };

test('T-587-UI-07: runs show in value order, top 2 ticked, hubs as "+ N shared hubs", footer counts, drag and tick work', async () => {
  const ui = await open(DISCOVER);
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="runsPlan"]');
    await step.waitFor({ timeout: 15000 });
    const rows = step.locator('[data-run-row]');
    assert.equal(await rows.count(), 6);
    const first = await rows.nth(0).innerText();
    assert.match(first, /1\.\s*Orders/);
    assert.match(first, /24 core tables/);
    assert.match(first, /\+ 4 shared hubs/);
    assert.match(first, /late deliveries, returns/);
    assert.match(await rows.nth(1).innerText(), /Customers \/ Customer Service/);
    const ticks = () => rows.evaluateAll((els) => els.map((el) => el.querySelector('input[type="checkbox"]').checked));
    assert.deepEqual(await ticks(), [true, true, false, false, false, false], 'only the top 2 are preselected');
    assert.equal((await step.innerText()).includes('2 selected run now, 4 deferred'), true);
    await until(async () => (await out(page, 'Step ready')) === 'yes', 'ready with a selection');

    // drag run 3 (Finance) above run 1
    await rows.nth(2).locator('[data-run-handle]').dragTo(rows.nth(0));
    await until(async () => /1\.\s*Finance/.test(await rows.nth(0).innerText()), 'Finance is run 1 after the drag');
    assert.match(await rows.nth(1).innerText(), /2\.\s*Orders/);
    assert.deepEqual(await ticks(), [false, true, true, false, false, false], 'a run keeps its tick when it moves');
    assert.ok((await step.innerText()).includes('2 selected run now, 4 deferred'));

    await rows.nth(1).locator('input[type="checkbox"]').uncheck();
    assert.ok((await step.innerText()).includes('1 selected run now, 5 deferred'));
    await rows.nth(5).locator('input[type="checkbox"]').check();
    await rows.nth(0).locator('input[type="checkbox"]').check();
    assert.ok((await step.innerText()).includes('3 selected run now, 3 deferred'));

    const draft = JSON.parse(await out(page, 'Wizard draft'));
    assert.equal(draft.runPlan.runs.length, 6);
    assert.equal(draft.runPlan.runs[0].plan.plan_version, 1);
    assert.equal(draft.runPlan.runs[0].plan.domain, 'Finance');
    assert.deepEqual(draft.runPlan.runs.map((r) => r.plan.order), [1, 2, 3, 4, 5, 6]);
    assert.deepEqual(draft.runPlan.runs.map((r) => r.selected), [true, false, true, false, false, true]);
    assert.ok(!/cross/i.test(await step.innerText()), 'no cross-domain run row');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('T-587-UI-07: a domain under 8 tables is offered for merge and the merge takes it into the target', async () => {
  const ui = await open(DISCOVER);
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="runsPlan"]');
    await step.waitFor({ timeout: 15000 });
    const offer = step.locator('[data-merge-offer]');
    assert.equal(await offer.count(), 1);
    assert.match(await offer.innerText(), /Facilities/);
    await offer.getByRole('button', { name: /merge/i }).click();
    await until(async () => (await step.locator('[data-run-row]').count()) === 5, 'five runs after the merge');
    assert.equal(await step.locator('[data-merge-offer]').count(), 0);
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

test('T-587-UI-11: Match lists each run with its use cases, "No supporting data" with the count, and the Match footer', async () => {
  const ui = await open({ path: 'match', domains: DOMAINS, hubs: HUBS, useCases: USE_CASES });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="runsPlan"]');
    await step.waitFor({ timeout: 15000 });
    const rows = step.locator('[data-run-row]');
    assert.equal(await rows.count(), 3);
    const first = await rows.nth(0).innerText();
    assert.match(first, /Reduce late deliveries in the last mile \(\+1\)/);
    assert.match(first, /Match Run/);
    assert.ok(!/Discover Run/.test(await step.innerText()));
    const none = step.locator('[data-no-support]');
    assert.match(await none.innerText(), /No supporting data/);
    assert.match(await none.innerText(), /1/);
    assert.match(await none.innerText(), /Plan the office party menu/);
    assert.ok((await step.innerText()).includes('3 runs, 4 of 5 use cases placed'));
    const draft = JSON.parse(await out(page, 'Wizard draft'));
    assert.equal(draft.runPlan.runs[0].plan.run_type, 'Match');
    assert.deepEqual(draft.runPlan.runs[0].plan.user_use_cases.map((u) => u.ref), ['u1', 'u5']);
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});
