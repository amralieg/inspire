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
const counts = async (step) => { const modes = await step.locator('[data-run-mode]').allInnerTexts(); const now = modes.filter((m) => m.trim() === 'Runs now').length; return `${now} Runs now, ${modes.length - now} Waits`; }; // the footer text is drawn by the wizard shell (REQ-606 I6)
const DISCOVER = { path: 'discover', domains: DOMAINS, hubs: HUBS };

// REQ-648 ranks runs by business fit (signal), best first; RC7W-W1a-08 (REQ-606) ticks the best two and offers a domain under 8 tables for merge instead of making it a run.
test('T-587-UI-07: runs rank by business fit (REQ-648), the best two ticked, hubs as "+ N shared hubs", footer counts, drag and tick work', async () => {
  const ui = await open(DISCOVER);
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="runsPlan"]');
    await step.waitFor({ timeout: 15000 });
    const rows = step.locator('[data-run-row]');
    assert.equal(await rows.count(), 5, 'Facilities has under 8 tables, so it is a merge offer and not a run');
    const first = await rows.nth(0).innerText();
    assert.match(first, /1\.\s*Orders/, 'the best business fit is first');
    assert.match(first, /24 core tables/);
    assert.match(first, /\+ 4 shared hubs/);
    assert.match(first, /late deliveries, returns/);
    assert.match(await rows.nth(1).innerText(), /2\.\s*Customers \/ Customer Service/);
    assert.match(await rows.nth(2).innerText(), /3\.\s*Finance/);
    assert.match(await rows.nth(4).innerText(), /5\.\s*Customers \/ Loyalty Program/, 'the weakest fit is last');
    const ticks = () => rows.evaluateAll((els) => els.map((el) => el.querySelector('input[type="checkbox"]').checked));
    assert.deepEqual(await ticks(), [true, true, false, false, false], 'RC7W-W1a-08: the best two runs are ticked by default');
    assert.equal(await counts(step), '2 Runs now, 3 Waits');
    await until(async () => (await out(page, 'Step ready')) === 'yes', 'ready with a selection');

    // drag run 3 (Finance) above run 1
    await rows.nth(2).locator('[data-run-handle]').dragTo(rows.nth(0));
    await until(async () => /1\.\s*Finance/.test(await rows.nth(0).innerText()), 'Finance is run 1 after the drag');
    assert.match(await rows.nth(1).innerText(), /2\.\s*Orders/);
    await rows.nth(0).locator('input[type="checkbox"]').check();
    assert.deepEqual(await ticks(), [true, true, true, false, false], 'a run keeps its own tick');
    assert.ok((await counts(step)) === '3 Runs now, 2 Waits');

    const draft = JSON.parse(await out(page, 'Wizard draft'));
    assert.equal(draft.runPlan.runs.length, 5);
    assert.equal(draft.runPlan.runs[0].plan.plan_version, 1);
    assert.equal(draft.runPlan.runs[0].plan.domain, 'Finance');
    assert.deepEqual(draft.runPlan.runs.map((r) => r.plan.order), [1, 2, 3, 4, 5]);
    assert.deepEqual(draft.runPlan.runs.map((r) => r.selected), [true, true, true, false, false]);
    assert.ok(!/cross/i.test(await step.innerText()), 'no cross-domain run row');
    assert.deepEqual(errors(ui), []);
  } finally { await ui.close(); }
});

// REQ-648: Review & start has Select all and Deselect all; with nothing selected the step is not ready and says to pick at least one.
test('T-648-01: Select all and Deselect all switch every run; at least one run is required', async () => {
  const ui = await open(DISCOVER);
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="runsPlan"]');
    await step.locator('[data-run-row]').first().waitFor({ timeout: 15000 });
    const rows = step.locator('[data-run-row]');
    const ticks = () => rows.evaluateAll((els) => els.map((el) => el.querySelector('input[type="checkbox"]').checked));
    await step.getByRole('button', { name: 'Deselect all', exact: true }).click();
    await until(async () => (await ticks()).every((t) => !t), 'every run unticked');
    assert.equal(await counts(step), '0 Runs now, 5 Waits');
    await until(async () => (await out(page, 'Step ready')) === 'no', 'not ready with no run selected');
    assert.match(await step.locator('[data-runs-blocked]').innerText(), /at least one run/i);
    await step.getByRole('button', { name: 'Select all', exact: true }).click();
    await until(async () => (await ticks()).every(Boolean), 'every run ticked');
    await until(async () => (await out(page, 'Step ready')) === 'yes', 'ready again');
    assert.equal(await step.locator('[data-runs-blocked]').count(), 0);
    const draft = JSON.parse(await out(page, 'Wizard draft'));
    assert.ok(draft.runPlan.runs.every((r) => r.selected), 'the draft the Start button reads holds all runs');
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
    assert.equal(await step.locator('[data-run-row]').count(), 5, 'Facilities is not a run before the merge');
    await until(async () => /29 core tables/.test(await step.locator('[data-run-row]').first().innerText()), 'Orders holds the merged tables');
    assert.equal(await step.locator('[data-run-row]').count(), 5);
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

// T-593-P4-01, superseded by REQ-648: for any plan size the runs are listed best business fit first and the best two are ticked Runs now and the rest wait.
const many = (n) => Array.from({ length: n }, (_, i) => ({ name: `Area ${String(i + 1).padStart(2, '0')}`, tables: [`main.a${i}.t01`, `main.a${i}.t02`, `main.a${i}.t03`, `main.a${i}.t04`, `main.a${i}.t05`, `main.a${i}.t06`, `main.a${i}.t07`, `main.a${i}.t08`, `main.a${i}.t09`], signal: ((i * 7) % 29) + 1, signalText: '' })); // distinct signals
for (const n of [4, 11, 28]) {
  test(`T-593-P4-01: a ${n}-run plan lists runs by business fit, best first, best two Runs now, the rest wait (RC7W-W1a-08)`, async () => {
    const domains = many(n);
    const ranked = [...domains].sort((a, b) => b.signal - a.signal).map((d) => d.name);
    const ui = await open({ path: 'discover', domains, hubs: [] });
    try {
      const step = ui.page.locator('[data-wiz-step="runsPlan"]');
      await step.locator('[data-run-mode]').first().waitFor({ timeout: 15000 });
      const rows = step.locator('[data-run-row]');
      assert.equal(await rows.count(), n);
      const got = await rows.evaluateAll((els) => els.map((el) => ({ name: el.querySelector('b').textContent.replace(/^\d+\.\s*/, ''), mode: el.querySelector('[data-run-mode]').textContent.trim(), ticked: el.querySelector('input[type="checkbox"]').checked })));
      assert.deepEqual(got.map((r) => r.name), ranked, 'the list is ranked by business fit');
      assert.ok(got.every((r, i) => (r.mode === 'Runs now') === (i < 2) && r.ticked === (i < 2)), 'the best two are ticked by default');
      assert.equal(await counts(step), `2 Runs now, ${n - 2} Waits`);
    } finally { await ui.close(); }
  });
}
