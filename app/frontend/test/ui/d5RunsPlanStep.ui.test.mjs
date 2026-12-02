// d5 acceptance (REQ-587 W7, T-587-UI-07, T-587-UI-11 UI half): the Runs step. Written first; the builder may not edit this file.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { footerText, planRuns } from '../../src/lib/runPlanner.js';
import { DOMAINS, HUBS, USE_CASES } from './d5RunPlannerFixtures.mjs';

test.after(closeBrowser);

const errors = (ui) => ui.pageErrors.filter((line) => !/status of (40[13]|500)/.test(line));
const open = (draft) => openUi('wizStep', {}, '&step=runsPlan', { init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, draft) });
const out = (page, name) => page.locator(`output[aria-label="${name}"]`).innerText();
const counts = async (step) => { const modes = await step.locator('[data-run-mode]').allInnerTexts(); const now = modes.filter((m) => m.trim() === 'Run Now').length; return `${now} Run Now, ${modes.length - now} Deferred`; }; // the footer text is drawn by the wizard shell (REQ-606 I6)
const DISCOVER = { path: 'discover', domains: DOMAINS, hubs: HUBS };

test('T-587-UI-07: runs show in Domains order (REQ-606 finding 12), top 2 by signal ticked, hubs as "+ N shared hubs", footer counts, drag and tick work', async () => {
  const ui = await open(DISCOVER);
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="runsPlan"]');
    await step.waitFor({ timeout: 15000 });
    const rows = step.locator('[data-run-row]');
    assert.equal(await rows.count(), 6);
    const first = await rows.nth(2).innerText();
    assert.match(first, /3\.\s*Orders/);
    assert.match(first, /24 core tables/);
    assert.match(first, /\+ 4 shared hubs/);
    assert.match(first, /late deliveries, returns/);
    assert.match(await rows.nth(3).innerText(), /Customers \/ Customer Service/);
    const ticks = () => rows.evaluateAll((els) => els.map((el) => el.querySelector('input[type="checkbox"]').checked));
    assert.deepEqual(await ticks(), [false, false, true, true, false, false], 'only the top 2 by signal are preselected');
    assert.equal(await counts(step), '2 Run Now, 4 Deferred');
    await until(async () => (await out(page, 'Step ready')) === 'yes', 'ready with a selection');

    // drag run 3 (Orders) above run 1
    await rows.nth(2).locator('[data-run-handle]').dragTo(rows.nth(0));
    await until(async () => /1\.\s*Orders/.test(await rows.nth(0).innerText()), 'Orders is run 1 after the drag');
    assert.match(await rows.nth(1).innerText(), /2\.\s*Finance/);
    assert.deepEqual(await ticks(), [true, false, false, true, false, false], 'a run keeps its tick when it moves');
    assert.ok((await counts(step)) === '2 Run Now, 4 Deferred');

    await rows.nth(0).locator('input[type="checkbox"]').uncheck();
    assert.ok((await counts(step)) === '1 Run Now, 5 Deferred');
    await rows.nth(5).locator('input[type="checkbox"]').check();
    await rows.nth(0).locator('input[type="checkbox"]').check();
    assert.ok((await counts(step)) === '3 Run Now, 3 Deferred');

    const draft = JSON.parse(await out(page, 'Wizard draft'));
    assert.equal(draft.runPlan.runs.length, 6);
    assert.equal(draft.runPlan.runs[0].plan.plan_version, 1);
    assert.equal(draft.runPlan.runs[0].plan.domain, 'Orders');
    assert.deepEqual(draft.runPlan.runs.map((r) => r.plan.order), [1, 2, 3, 4, 5, 6]);
    assert.deepEqual(draft.runPlan.runs.map((r) => r.selected), [true, false, false, true, false, true]);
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
    const first = await rows.nth(1).innerText();
    assert.match(first, /Reduce late deliveries in the last mile \(\+1\)/);
    assert.match(first, /Match Run/);
    assert.ok(!/Discover Run/.test(await step.innerText()));
    const none = step.locator('[data-no-support]');
    assert.match(await none.innerText(), /No supporting data/);
    assert.match(await none.innerText(), /1/);
    assert.match(await none.innerText(), /Plan the office party menu/);
    assert.equal(footerText(planRuns({ domains: DOMAINS, hubs: HUBS, userUseCases: USE_CASES, runType: 'Match' }), 'Match'), '3 runs, 4 of 5 use cases placed'); // drawn in the wizard footer
    const draft = JSON.parse(await out(page, 'Wizard draft'));
    assert.equal(draft.runPlan.runs[1].plan.run_type, 'Match');
    assert.deepEqual(draft.runPlan.runs[1].plan.user_use_cases.map((u) => u.ref), ['u1', 'u5']);
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

// T-593-P4-01 (REQ-593 P4, REQ-587a W7 "Top 2 by value"): for any plan size the 2 highest-signal runs read Run Now wherever they sit, the rest Deferred, and the count is 2.
const many = (n) => Array.from({ length: n }, (_, i) => ({ name: `Area ${String(i + 1).padStart(2, '0')}`, tables: [`main.a${i}.t01`, `main.a${i}.t02`, `main.a${i}.t03`, `main.a${i}.t04`, `main.a${i}.t05`, `main.a${i}.t06`, `main.a${i}.t07`, `main.a${i}.t08`, `main.a${i}.t09`], signal: ((i * 7) % 29) + 1, signalText: '' })); // distinct signals
for (const n of [4, 11, 28]) {
  test(`T-593-P4-01: a ${n}-run plan marks exactly the 2 highest-signal runs Run Now and the rest Deferred`, async () => {
    const domains = many(n);
    const top = new Set([...domains].sort((a, b) => b.signal - a.signal).slice(0, 2).map((d) => d.name));
    const ui = await open({ path: 'discover', domains, hubs: [] });
    try {
      const step = ui.page.locator('[data-wiz-step="runsPlan"]');
      await step.locator('[data-run-mode]').first().waitFor({ timeout: 15000 });
      const rows = step.locator('[data-run-row]');
      assert.equal(await rows.count(), n);
      const got = await rows.evaluateAll((els) => els.map((el) => ({ name: el.querySelector('b').textContent.replace(/^\d+\.\s*/, ''), mode: el.querySelector('[data-run-mode]').textContent.trim(), ticked: el.querySelector('input[type="checkbox"]').checked })));
      assert.deepEqual(got.map((r) => r.name), domains.map((d) => d.name), 'the list keeps the Domains order');
      assert.deepEqual(got.map((r) => r.mode), got.map((r) => (top.has(r.name) ? 'Run Now' : 'Deferred')));
      assert.deepEqual(got.map((r) => r.ticked), got.map((r) => r.mode === 'Run Now'), 'marks and ticks agree');
      assert.equal(await counts(step), `2 Run Now, ${n - 2} Deferred`);
      const draft = JSON.parse(await out(ui.page, 'Wizard draft'));
      assert.deepEqual(draft.runPlan.runs.filter((r) => r.selected).map((r) => r.domain).sort(), [...top].sort(), 'the draft that the Start button counts holds the same 2 runs');
    } finally { await ui.close(); }
  });
}
