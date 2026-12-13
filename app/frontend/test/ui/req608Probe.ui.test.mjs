// REQ-608 acceptance / issue D02: the in-repo ui-flow probe (support/uiFlowProbe.js) on every view, light and dark. Target on each view:
// 0 hiddenChoices, 0 plainChoices, 0 smallTargets, 0 lowContrast, 0 hiddenUnderFooter, exactly 1 filled primary; the wizard dialog keeps one height and footer top.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { REVIEW_STATE } from './reviewFixtures.js';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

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
  const bad = RULES.filter((k) => got[k].length).map((k) => `${k} ${got[k].length} ${JSON.stringify(got[k])}`);
  if (got.primaries !== 1) bad.push(`primaries ${got.primaries}`);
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

  for (const [view, hash, name] of [['Review', '#/review/42', 'Review'], ['Monitor', '#/monitor/42', 'Monitor'], ['Build', '#/build/42', 'Build']]) {
    test(`REQ-608 probe, ${view}, ${theme}: 0 hiddenChoices, plainChoices, smallTargets, lowContrast, hiddenUnderFooter and 1 filled primary`, async () => {
      const ui = await openUi('app', { ...REVIEW_STATE, knownRuns: ['42', '41', '50', '51', '60', '61'] }, '', { mount, init: sized(theme) });
      try {
        await go(ui.page, hash);
        await heading(ui.page, name);
        check(`${view} ${theme}`, await probe(ui.page));
      } finally { await ui.close(); }
    });
  }
}
