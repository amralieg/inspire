// c17 (RC5-DOC-07, T-593-P2-01): at 1280x800 the Runs step fits: Move to run, Exclude and Include in a run lie inside their card,
// the step does not scroll sideways, and the left-out list is searchable. Written before the fix; never edited after the test commit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';
const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [], catalogs: ['main', 'sales'] };
const PREFIX = 'amr_ali_cat_02.airline_ops_semds.';
const NAMES = ['gate_assignment', 'crew_roster_schedule', 'flight_delay_events', 'baggage_handling_log', 'aircraft_maintenance_plan', 'passenger_checkin_audit', 'loyalty_tier_history', 'ticket_fare_changes'];
const FQN = NAMES.map((n) => PREFIX + n);
const IN_RUN = FQN.slice(0, 5);
const LEFT = FQN[5];
const SECOND = FQN.slice(6);
const tbl = (fqn) => ({ level: 'table', name: fqn.split('.')[2], fqn, in: true, reason: 'Business table', tables: 1, comment: 'Operational table for the airline' });
const RESULT = { partial: false, catalogs: [{ level: 'catalog', name: 'amr_ali_cat_02', fqn: 'amr_ali_cat_02', env: 'prod', kind: 'business', in: true, reason: 'Production business catalog', tables: 8, children: [
  { level: 'schema', name: 'airline_ops_semds', fqn: 'amr_ali_cat_02.airline_ops_semds', kind: 'business', in: true, reason: 'Business schema', tables: 8, children: FQN.map(tbl) },
] }] };
const mount = (app) => {
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 3 }] }));
  app.post('/api/inspire/scope/classify', (_req, res) => res.json(RESULT));
  app.post('/api/relationships', (_req, res) => res.json({ suggestions: [] }));
  app.post('/api/inspire/domains/propose', (_req, res) => res.json({ domains: [{ name: 'Operations', tables: IN_RUN, subdomains: [] }, { name: 'Loyalty and Commercial Pricing Programmes', tables: SECOND, subdomains: [{ name: 'Fare Changes and Tier Management', tables: SECOND }] }] }));
};
const init = (page) => page.addInitScript(() => {
  window.__INSPIRE_RUN_PLAN_CLIENT__ = { launchPlan: async () => ({ runs: [{ session_id: '7', run_id: '99' }] }) };
});
const next = (dialog) => dialog.getByRole('button', { name: /^(Next|Find suitable for me)$/ }); // the find-path Scope button carries its own name (RC5-APX-04)

test('c17: the Runs step fits 1280x800 and the left-out list is searchable', async () => {
  const ui = await openUi('choose', EMPTY, '', { mount, init });
  try {
    const { page } = ui;
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.locator('[data-start-new]').first().click();
    const dialog = page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.waitFor({ timeout: 15000 });
    await dialog.getByPlaceholder(BUSINESS).fill('Example Co');
    await next(dialog).click();
    await dialog.locator('[data-wiz-path="discover"]').click();
    await next(dialog).click();
    await dialog.locator('[data-wiz-step="data"]').locator('[data-wiz-kind="find"]').click();
    for (const id of ['tree', 'links', 'filters', 'domains', 'review']) {
      await until(async () => !(await next(dialog).isDisabled()), 'Next on', 20000);
      await next(dialog).click();
      const step = dialog.locator(`[data-wiz-step="${id}"]`);
      await step.waitFor();
      if (id === 'tree') await step.locator('[data-tree-totals]').waitFor({ timeout: 15000 });
      if (id === 'domains') await step.locator('[data-domain="Operations"]').waitFor({ timeout: 15000 });
      await until(async () => !/Loading this step/.test(await step.innerText()), `${id} loaded`);
    }
    // REQ-606: the runs list sits in Review & start.
    const step = dialog.locator('[data-wiz-step="review"]');
    const card = step.locator('[data-run-row]').filter({ hasText: '5 core tables' });
    await card.locator('summary', { hasText: 'Show tables' }).click();
    await card.locator('[data-run-table-row]').first().waitFor();
    const edges = await card.evaluate((c) => {
      const right = c.getBoundingClientRect().right;
      return [...c.querySelectorAll('[data-run-table-row]')].map((row) => ({
        exclude: row.querySelector('button[aria-label^="Exclude"]').getBoundingClientRect().right - right,
        move: [...row.querySelectorAll('button[data-run-chip]')].pop().getBoundingClientRect().right - right,
      }));
    });
    assert.equal(edges.length, 5);
    for (const e of edges) { assert.ok(e.exclude <= 0, `Exclude inside the card (over by ${e.exclude})`); assert.ok(e.move <= 0, `Move to run inside the card (over by ${e.move})`); }
    const scroll = await page.evaluate(() => {
      const bad = [];
      for (let el = document.querySelector('[data-wiz-step="review"]'); el; el = el.parentElement) if (el.scrollWidth > el.clientWidth + 1) bad.push(`${el.tagName}.${String(el.className).slice(0, 40)} ${el.scrollWidth}>${el.clientWidth}`);
      return bad;
    });
    assert.deepEqual(scroll, [], 'no sideways scroll in the step or its ancestors');
    const left = step.locator('[data-left-out]');
    await left.getByRole('button', { name: 'View' }).click(); // docs#13
    const row = left.locator(`[data-left-out-row="${LEFT}"]`);
    await row.waitFor();
    const search = left.getByRole('searchbox', { name: 'Search tables left out' });
    await search.fill('passenger_checkin');
    assert.equal(await row.count(), 1);
    await search.fill('zzz_no_such');
    assert.equal(await row.count(), 0);
  } finally { await ui.close(); }
});
