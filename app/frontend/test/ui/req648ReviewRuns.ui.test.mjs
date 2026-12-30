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

// c139g19 (Opus re-review): "best fit first" is judged from the signal each domain carries, not from the 1., 2., ... labels.
// a run's signal: the domain's own, or the sum of the subdomains it carries (a large domain splits into several runs)
const SIGNAL = {};
for (const d of DOMAINS) {
  const subs = d.subdomains || [];
  if (!subs.length) SIGNAL[d.name] = d.signal;
  const byName = Object.fromEntries(subs.map((x) => [x.name, x.signal]));
  SIGNAL[`@${d.name}`] = byName;
}
const openReversed = () => openUi('wizStep', {}, '&step=runsPlan', { init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, { path: 'discover', domains: [...DOMAINS].reverse(), hubs: HUBS }) });
// the domain name of each rendered row, top to bottom, and the problems when the signal does not fall from one row to the next
const judgeFit = (page) => page.evaluate((signal) => {
  const rows = [...document.querySelectorAll('[data-wiz-step="runsPlan"] [data-run-row]')];
  const names = rows.map((r) => r.querySelector('b').innerText.replace(/^\d+\.\s*/, '').split(' / '));
  const fit = names.map(([domain, ...subs]) => (subs.length ? subs.reduce((t, n) => t + (signal[`@${domain}`]?.[n] ?? NaN), 0) : signal[domain]));
  const problems = [];
  fit.forEach((f, i) => { if (!Number.isFinite(f)) problems.push(`row ${i + 1} (${names[i].join(' / ')}) has no known signal`); });
  for (let i = 1; i < fit.length; i += 1) if (fit[i] > fit[i - 1]) problems.push(`${names[i].join(' / ')} (${fit[i]}) is ranked below ${names[i - 1].join(' / ')} (${fit[i - 1]})`);
  return { names: names.map((n) => n[0]), problems };
}, SIGNAL);

test('REQ-648 must-keep: the rows follow descending signal even when the domains arrive in the opposite order', async () => {
  const ui = await openReversed();
  try {
    await ui.page.locator('[data-run-row]').first().waitFor({ timeout: 15000 });
    const { names, problems } = await judgeFit(ui.page);
    assert.deepEqual(problems, []);
    assert.equal(names[0], 'Orders', 'the strongest signal (90) is on top');
    assert.ok(names.indexOf('Orders') < names.indexOf('Customers') && names.indexOf('Customers') < names.indexOf('Finance'), `Orders 90 > Customers 70 > Finance 50, got ${names.join(', ')}`);
  } finally { await ui.close(); }
});

test('REQ-648 must-fail: rows that keep their 1..n labels but swap which domain sits first are caught by signal, not by the labels', async () => {
  const ui = await openReversed();
  try {
    await ui.page.locator('[data-run-row]').first().waitFor({ timeout: 15000 });
    await ui.page.evaluate(() => { // the planted sort regression: names 1 and 2 trade places, the numbering stays 1., 2.
      const [a, b] = [...document.querySelectorAll('[data-wiz-step="runsPlan"] [data-run-row] b')].slice(0, 2);
      const [ta, tb] = [a.textContent.replace(/^\d+\.\s*/, ''), b.textContent.replace(/^\d+\.\s*/, '')];
      a.textContent = `1. ${tb}`; b.textContent = `2. ${ta}`;
    });
    assert.deepEqual(await judgePlan(ui.page), [], 'the label judge alone cannot see this regression');
    const { problems } = await judgeFit(ui.page);
    process.stdout.write(`planted swap: ${problems.join('; ')}\n`);
    assert.ok(problems.some((p) => /is ranked below/.test(p)), problems.join('; '));
  } finally { await ui.close(); }
});
