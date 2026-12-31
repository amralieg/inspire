// a12 (REQ-587; RC0-2-03): an empty plan blocks Start with a plain reason and one next action. Written first, fails on the base.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { planStartable } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

test('RC0-2-03: the Runs step with no runs says why and what to do, and is not ready', async () => {
  const ui = await openUi('wizStep', {}, '&step=runsPlan', { init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, { path: 'discover', domains: [], hubs: [], tables: [] }) });
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="runsPlan"]');
    await step.waitFor({ timeout: 15000 });
    const reason = step.locator('[data-runs-blocked]');
    await until(async () => (await reason.count()) === 1, 'the reason shows');
    assert.match(await reason.innerText(), /No tables were placed in a run: go back to Data and narrow the scope/);
    assert.equal(await page.locator('output[aria-label="Step ready"]').innerText(), 'no');
  } finally { await ui.close(); }
});

test('RC0-2-03: Start is off for a plan with no run ticked and on for one with a run ticked (must-keep)', () => {
  assert.equal(planStartable({ runs: [] }), false);
  assert.equal(planStartable({ runs: [{ selected: false }] }), false);
  assert.equal(planStartable({ runs: [{ selected: true }] }), true);
  assert.equal(planStartable(null), false);
});

// c33_fail2 (RC7W-W1b-08): a run left with 0 tables cannot be started; with every run empty Start stays off and the reason is plain.
const DRAFT = { path: 'discover', domains: [{ name: 'Sales', tables: ['main.s.a1', 'main.s.a2'] }, { name: 'Ops', tables: ['main.s.b1'] }], hubs: [], tables: ['main.s.a1', 'main.s.a2', 'main.s.b1'] };
const openReview = (answer) => openUi('wizStep', {}, '&step=runsPlan', { init: async (page) => {
  await page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, DRAFT);
  await page.route('**/api/run/check', (route) => route.fulfill(answer));
} });
const refuse = (names) => ({ status: 403, contentType: 'application/json', body: JSON.stringify({ error: 'You cannot read some tables', unreadable: names }) });

test('RC7W-W1b-08: a run with 0 tables cannot be ticked and says why; the other run still starts', async () => {
  const ui = await openReview(refuse(['main.s.a1', 'main.s.a2']));
  try {
    const step = ui.page.locator('[data-wiz-step="runsPlan"]');
    const row = step.locator('[data-run-row="sales"]');
    await row.waitFor({ timeout: 15000 });
    await until(async () => /0 core tables/.test(await row.innerText()), 'the refused check reaches the Sales row'); // the check answers 300 ms after the row draws
    assert.match(await row.innerText(), /0 core tables/);
    assert.match(await row.innerText(), /You cannot read any table of this run/);
    assert.equal(await row.locator('input[type=checkbox]').isDisabled(), true);
    await until(async () => (await ui.page.locator('output[aria-label="Step ready"]').innerText()) === 'yes', 'the Ops run can start');
  } finally { await ui.close(); }
});

test('RC7W-W1b-08: with every run empty Start is off and the reason says to ask for SELECT', async () => {
  const ui = await openReview(refuse(['main.s.a1', 'main.s.a2', 'main.s.b1']));
  try {
    const reason = ui.page.locator('[data-wiz-step="runsPlan"] [data-runs-blocked]');
    await reason.waitFor({ timeout: 15000 });
    assert.match(await reason.innerText(), /You cannot read any table in this scope\. Ask for SELECT or pick other tables\./);
    assert.equal(await ui.page.locator('output[aria-label="Step ready"]').innerText(), 'no');
  } finally { await ui.close(); }
});

test('RC7W-W1a-09: a check that fails for another reason shows the error and keeps Start off', async () => {
  const ui = await openReview({ status: 500, contentType: 'application/json', body: JSON.stringify({ error: 'The warehouse timed out' }) });
  try {
    const reason = ui.page.locator('[data-wiz-step="runsPlan"] [data-runs-blocked]');
    await reason.waitFor({ timeout: 15000 });
    assert.match(await reason.innerText(), /could not check which tables you can read/i);
    assert.equal(await ui.page.locator('output[aria-label="Step ready"]').innerText(), 'no');
  } finally { await ui.close(); }
});
