// REQ-648: Review & start lists one run per domain, best business fit first, all ticked, with Select all / Deselect all and at least one required;
// the Runs page keeps unticked runs under Deferred, running and finished under Active, and the top suggests the next best run and its benefit.
// Runs the real step and page; the planted cases mutate the rendered page and the same judge must catch them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { DOMAINS, HUBS } from './d5RunPlannerFixtures.mjs';

test.after(closeBrowser);

const openPlan = () => openUi('wizStep', {}, '&step=runsPlan', { init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, { path: 'discover', domains: DOMAINS, hubs: HUBS }) });
const out = (page, name) => page.locator(`output[aria-label="${name}"]`).innerText();
// the review criteria: fit order 1..n from the top, every run ticked, both bulk buttons present
const judgePlan = (page) => page.evaluate(() => {
  const step = document.querySelector('[data-wiz-step="runsPlan"]');
  const rows = [...step.querySelectorAll('[data-run-row]')];
  const problems = [];
  rows.forEach((r, i) => { if (!new RegExp(`(^|\\s)${i + 1}\\.\\s*[A-Z]`).test(r.innerText)) problems.push(`row ${i + 1} is not ranked ${i + 1}`); });
  if (!rows.every((r) => r.querySelector('input[type="checkbox"]').checked)) problems.push('not every run is ticked by default');
  const labels = [...step.querySelectorAll('button')].map((b) => b.textContent.trim());
  for (const l of ['Select all', 'Deselect all']) if (!labels.includes(l)) problems.push(`no ${l} button`);
  return problems;
});

test('REQ-648 must-keep: runs ranked best fit first, all ticked, Select all and Deselect all present; none ticked means not ready, all ticked ready', async () => {
  const ui = await openPlan();
  const { page } = ui;
  try {
    const step = page.locator('[data-wiz-step="runsPlan"]');
    await step.locator('[data-run-row]').first().waitFor({ timeout: 15000 });
    assert.deepEqual(await judgePlan(page), []);
    await step.getByRole('button', { name: 'Deselect all', exact: true }).click();
    await until(async () => (await out(page, 'Step ready')) === 'no', 'not ready with nothing selected');
    await step.getByRole('button', { name: 'Select all', exact: true }).click();
    await until(async () => (await out(page, 'Step ready')) === 'yes', 'ready again');
  } finally { await ui.close(); }
});

test('REQ-648 must-fail: an unticked default, a mis-ranked row and a missing Deselect all are each caught', async () => {
  const plants = {
    'unticked default': [(d) => { d.querySelector('[data-run-row] input[type="checkbox"]').checked = false; }, /not every run is ticked/],
    'mis-ranked': [(d) => { const ol = d.querySelector('[data-run-row]').parentElement; ol.append(ol.firstElementChild); }, /row 1 is not ranked 1/],
    'no Deselect all': [(d) => { [...d.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Deselect all').remove(); }, /no Deselect all button/],
  };
  for (const [name, [plant, expect]] of Object.entries(plants)) {
    const ui = await openPlan();
    try {
      await ui.page.locator('[data-run-row]').first().waitFor({ timeout: 15000 });
      await ui.page.evaluate(`(${plant.toString()})(document)`);
      const problems = await judgePlan(ui.page);
      process.stdout.write(`planted ${name}: ${problems.join('; ')}\n`);
      assert.ok(problems.some((p) => expect.test(p)), `${name} not caught: ${problems.join('; ')}`);
    } finally { await ui.close(); }
  }
});

const run = (id, order, status, extra = {}) => ({ plan_id: id, session_id: '7001', domain: `Dom${id}`, status, order, subdomains: [], core_tables: [`m.s.${id}`], context_tables: [], ...extra });
const RUNS = [run('a', 1, 'running'), run('b', 2, 'queued', { reason: 'Billing is the best fit' }), run('c', 3, 'done'), run('d', 4, 'deferred'), run('e', 5, 'deferred')];
const openRuns = () => openUi('runs', {}, '', { mount: (app) => { app.get('/api/inspire/runplans', (_req, res) => res.json({ runs: RUNS })); } });
// the Runs page criteria: Active holds the running, queued and finished runs, Deferred the rest; the top names the first queued run and its benefit
const judgeRuns = async (page) => {
  const ids = () => page.locator('[data-run-row]').evaluateAll((els) => els.map((e) => e.getAttribute('data-run-row')).sort().join(','));
  const problems = [];
  if ((await ids()) !== 'a,b,c') problems.push(`Active lists ${await ids()}`);
  const line = page.locator('[data-next-best-run]');
  if ((await line.getAttribute('data-next-best-run')) !== 'b' || !/Next best run: Domb.*Billing is the best fit/.test(await line.innerText())) problems.push('next best run line is wrong');
  await page.locator('[data-runs-tab="deferred"]').click();
  await page.waitForFunction(() => document.querySelector('[data-run-row="d"]'), null, { timeout: 5000 });
  if ((await ids()) !== 'd,e') problems.push(`Deferred lists ${await ids()}`);
  return problems;
};

test('REQ-648 must-keep and must-fail: Active and Deferred tabs and the next best run line; a planted wrong suggestion is caught', async () => {
  const ui = await openRuns();
  try {
    await ui.page.locator('[data-next-best-run]').waitFor({ timeout: 15000 });
    assert.deepEqual(await judgeRuns(ui.page), []);
  } finally { await ui.close(); }
  const bad = await openRuns();
  try {
    await bad.page.locator('[data-next-best-run]').waitFor({ timeout: 15000 });
    await bad.page.evaluate(() => { document.querySelector('[data-next-best-run]').setAttribute('data-next-best-run', 'd'); }); // the planted regression: a deferred run suggested
    const problems = await judgeRuns(bad.page);
    process.stdout.write(`planted next best: ${problems.join('; ')}\n`);
    assert.ok(problems.includes('next best run line is wrong'), problems.join('; '));
  } finally { await bad.close(); }
});
