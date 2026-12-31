// REQ-608 acceptance / issue D02: the in-repo ui-flow probe (support/uiFlowProbe.js) on every view, light and dark. Target on each view:
// 0 hiddenChoices, 0 plainChoices, 0 smallTargets, 0 lowContrast, 0 hiddenUnderFooter, exactly 1 filled primary; the wizard dialog keeps one height and footer top.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { STUDIO_STATE } from './implementFixtures.js';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

// Start with runs (REQ-608 fix608d): the Home page the wizard probe never saw. Same fixture shape as the run-card tests.
const agoMs = (ms) => new Date(Date.now() - ms).toISOString();
const START_RUNS = { 81: 'Alpha Bakery', 82: 'Beta Foods' };
const START_STATE = {
  sessions: Object.entries(START_RUNS).map(([sid, name], i) => ({
    session_id: sid, business_name: name, completed_percent: 100, processing_status: 'done', create_at: agoMs(60000 * (i + 1)), completed_on: agoMs(60000 * (i + 1)), business_runs: 1, business_rank: 1,
    usecase_overview: { total: 4, high: 1, meets: 2, below: 1, domains: 2, unread: {}, avg_inspire_score: 7, preview_use_cases: [{ Name: 'Forecast demand', name_with_technique: null }], use_case_titles: ['Forecast demand', 'Cut energy', 'Route trucks', 'Spot waste'] } })),
  portfolioRuns: [{ runs: '2', businesses: '2' }],
  portfolioUseCases: [{ sid: null, is_total: '1', use_cases: '8', domains: '3', subdomains: '4', best_of_best: '0' }, ...Object.keys(START_RUNS).map((sid) => ({ sid, is_total: '0', use_cases: '4', domains: '2', subdomains: '2', best_of_best: '0' }))],
  portfolioMvps: [{ sid: null, is_total: '1', mvps_started: '3', mvps_live: '2', mvps_building: '1', mvps_failed: '0', apps: '1', dashboards: '1', genie_spaces: '1', alerts: '0' }],
};

const PROBE = fs.readFileSync(new URL('./support/uiFlowProbe.js', import.meta.url), 'utf8');
const RULES = ['hiddenChoices', 'plainChoices', 'smallTargets', 'lowContrast', 'hiddenUnderFooter'];
const SIZE = { width: 1280, height: 800 };
const DEFAULTS = { envSkipsSetupWizard: true, isDatabricksApp: true, databricksHost: 'https://workspace.example.com', warehouseId: 'wh1', inspireDatabase: 'main.inspire', notebookPath: '/Shared/inspire_ai' };
const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [], catalogs: ['main', 'sales'] };
const mount = (app) => {
  app.get('/api/defaults', (_req, res) => res.json(DEFAULTS));
  app.get('/api/showcase', (_req, res) => res.json({}));
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 3 }] }));
};
const sized = (theme) => async (page) => {
  await page.setViewportSize(SIZE);
  if (theme === 'dark') {
    await page.addInitScript(() => {
      localStorage.setItem('inspire_theme', 'dark');
      document.addEventListener('DOMContentLoaded', () => document.documentElement.classList.add('dark'));
    });
  }
};
const probe = async (page) => { await page.waitForTimeout(600); return JSON.parse(await page.evaluate(PROBE)); };
// The numbers the acceptance counts, one line per view: a failing assert prints them.
const counts = (r) => ({ ...Object.fromEntries(RULES.map((k) => [k, r[k]])), primaries: r.primaries });
function check(view, r) {
  const got = counts(r);
  const bad = RULES.filter((k) => got[k].length).map((k) => `${k} ${got[k].length} ${JSON.stringify(got[k])}${k === "hiddenUnderFooter" ? ` footer ${JSON.stringify(r.footer)} dialog ${JSON.stringify(r.dialog)}` : ""}`);
  if (got.primaries !== 1) bad.push(`primaries ${got.primaries} ${JSON.stringify(r.primaryList)}${got.primaries ? '' : ` buttons ${JSON.stringify(r.buttonList)}`}`);
  assert.deepEqual(bad, [], `${view}: ${bad.join('; ')}`);
}
async function go(page, hash) {
  await page.waitForLoadState('networkidle');
  await page.waitForFunction(() => !document.body.innerText.includes('Connecting to workspace'), null, { timeout: 20000 });
  await page.evaluate((target) => { window.location.hash = target; }, hash);
}
const heading = (page, name) => page.locator('h1').filter({ hasText: new RegExp(`^${name}$`) }).waitFor({ timeout: 20000 });

for (const theme of ['light', 'dark']) {
  test(`REQ-608 probe, wizard steps, ${theme}: every step passes the probe rules; the dialog height and footer top never change`, async () => {
    const ui = await openUi('choose', EMPTY, '', { mount, init: sized(theme) });
    try {
      const { page } = ui;
      await page.locator('[data-start-new]').first().click();
      const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
      await dialog.waitFor({ timeout: 15000 });
      const next = dialog.getByRole('button', { name: /^(Next|Find suitable for me)$/ });
      const frame = () => dialog.evaluate((d) => { const b = [...d.querySelectorAll('button')].find((x) => /^Next$|Find suitable/.test(x.textContent.trim())); return [Math.round(d.getBoundingClientRect().height), b && Math.round(b.getBoundingClientRect().top)]; });
      const seen = [];
      const view = async (name) => { const r = await probe(page); seen.push([name, await frame(), r]); };
      await view('Start');
      await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
      await view('Start filled');
      await next.click();
      await view('Path');
      await dialog.locator('[data-wiz-path="discover"]').click();
      await view('Path picked');
      await next.click();
      await view('Choose');
      await dialog.locator('[data-wiz-step="data"]').locator('[data-wiz-kind="find"]').click();
      await until(async () => !(await next.isDisabled()), 'Next on', 20000);
      await view('Data');
      const problems = [];
      for (const [name, , r] of seen) { try { check(`${name} ${theme}`, r); } catch (e) { problems.push(e.message); } }
      assert.deepEqual(problems, []);
      for (const [name, f] of seen) assert.deepEqual(f, seen[0][1], `${name}: dialog height and footer top`);
    } finally { await ui.close(); }
  });

  test(`REQ-608 probe, Review, ${theme}: 0 hiddenChoices, plainChoices, smallTargets, lowContrast, hiddenUnderFooter and 1 filled primary`, async () => {
    const ui = await openUi('app', { ...REVIEW_STATE, knownRuns: ['42', '41', '50', '51', '60', '61'] }, '', { mount, init: sized(theme) });
    try {
      await go(ui.page, '#/review/42');
      await heading(ui.page, 'Review');
      await idle(ui.page);
      check(`Review ${theme}`, await probe(ui.page));
    } finally { await ui.close(); }
  });

  // A finished run: its one primary is Open in Review (a running run shows none by REQ-511).
  test(`REQ-608 probe, Monitor, ${theme}: the finished-run page passes every rule with 1 filled primary`, async () => {
    const stage = (name, extra = {}) => ({ session_id: '42', stage_name: name, step_name: `${name} step`, sub_step_name: '', status: 'ended_success', message: name, progress_increment: 5, last_updated: new Date(Date.now() - 120000).toISOString(), result_json: {}, ...extra });
    const steps = ['Setup', 'Business Understanding', 'Data Preparation', 'Use Case Generation', 'Domain Clustering', 'Prioritization', 'Implementation', 'Executive Readout'].map((n, i) => ({ step_id: String(i + 1), ...stage(n) }));
    const run = { life_cycle_state: 'TERMINATED', result_state: 'SUCCESS', start_time: Date.now() - 3600000, end_time: Date.now() - 60000, tasks: [] };
    const backend = (app) => {
      mount(app);
      app.get('/api/inspire/session', (_req, res) => res.json({ session: { session_id: '42', business_name: 'Example Co', create_at: new Date(Date.now() - 3600000).toISOString(), completed_percent: 100, completed_on: new Date(Date.now() - 60000).toISOString(), last_updated: new Date(Date.now() - 60000).toISOString(), processing_status: 'done' } }));
      app.get('/api/inspire/steps', (req, res) => res.json({ steps: req.query.since ? [] : steps }));
      app.post('/api/inspire/ack', (_req, res) => res.json({ success: true }));
      app.get('/api/run/777/cancel', (_req, res) => res.json({ allowed: true }));
      app.get('/api/run/777', (_req, res) => res.json({ run_id: 777, run_name: 'Inspire Discover', run_page_url: 'https://workspace.example.com/#job/1/run/777', ...run }));
    };
    const ui = await openUi('monitor', {}, '', { mount: backend, init: sized(theme) });
    try {
      await ui.page.locator('[data-monitor-hero][data-state="done"]').first().waitFor({ timeout: 25000 });
      check(`Monitor ${theme}`, await probe(ui.page));
    } finally { await ui.close(); }
  });

  test(`REQ-608 probe, Build, ${theme}: 0 hiddenChoices, plainChoices, smallTargets, lowContrast, hiddenUnderFooter and 1 filled primary`, async () => {
    const ui = await openUi('implement', STUDIO_STATE, '', { mount, init: sized(theme) });
    try {
      await ui.page.getByRole('heading', { name: /Build/ }).first().waitFor({ timeout: 25000 });
      check(`Build ${theme}`, await probe(ui.page));
    } finally { await ui.close(); }
  });

  test(`REQ-608 probe, Start with runs, ${theme}: 0 plainChoices and 0 smallTargets (Recent | Value, Change, stat chips, totals header)`, async () => {
    const ui = await openUi('choose', START_STATE, '', { mount, init: sized(theme) });
    try {
      await ui.page.locator('[data-run-sort]').waitFor({ timeout: 25000 });
      const r = await probe(ui.page);
      const bad = ['plainChoices', 'smallTargets', 'hiddenChoices'].filter((k) => r[k].length).map((k) => `${k} ${JSON.stringify(r[k])}`);
      assert.deepEqual(bad, [], `Start ${theme}: ${bad.join('; ')}`);
    } finally { await ui.close(); }
  });

  // fix608d: the Build detail asks for a money rule ("Set rule" link) when the estimate is set_rule; it is a target like any other.
  test(`REQ-608 probe, Build with "Set rule", ${theme}: the Set rule link is at least 24 px high and nothing else is a small target`, async () => {
    const withRule = (app) => { mount(app); app.get('/api/inspire/value/estimates', (_req, res) => res.json({ use_cases: { 'N01-U01': { status: 'set_rule' } } })); };
    const ui = await openUi('app', { ...REVIEW_STATE, history: [] }, '', { mount: withRule, init: sized(theme) });
    try {
      await go(ui.page, '#/build/42/N01-U01');
      await ui.page.locator('[data-value-set-rule]').first().waitFor({ timeout: 25000 });
      const r = await probe(ui.page);
      assert.deepEqual(r.smallTargets, [], `Build Set rule ${theme}: ${JSON.stringify(r.smallTargets)}`);
    } finally { await ui.close(); }
  });

  // fix608c: the Home page and the empty Start page (outside the wizard dialog): exactly one filled primary, no low contrast.
  test(`REQ-608 probe, Home, ${theme}: 1 filled primary and 0 lowContrast`, async () => {
    const ui = await openUi('landing', {}, '', { mount, init: sized(theme) });
    try {
      await ui.page.locator('[data-landing-actions]').first().waitFor();
      check(`Home ${theme}`, await probe(ui.page));
    } finally { await ui.close(); }
  });

  test(`REQ-608 probe, Start empty, ${theme}: 1 filled primary (the step chip is not one)`, async () => {
    const ui = await openUi('choose', EMPTY, '', { mount, init: sized(theme) });
    try {
      await ui.page.locator('[data-start-new]').first().waitFor({ timeout: 25000 });
      check(`Start ${theme}`, await probe(ui.page));
    } finally { await ui.close(); }
  });
}
