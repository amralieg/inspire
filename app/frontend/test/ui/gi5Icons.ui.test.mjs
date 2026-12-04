// GI-5 (REQ-626) acceptance: every wizard step title and pill, every choice card, every use case row, the reader title and the domain tiles carry one icon;
// the domain icon is iconFor(domain) from the one shared table. Written before the code; never edited after the test commit.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { closeBrowser, openUi, until } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';
import { iconFor } from '../../src/lib/iconWords.js';
import { REVIEW_RESULTS, REVIEW_STATE } from './reviewFixtures.js';
import { openReader } from './reviewRows.mjs';
import { PLAN } from './c33WizFixtures.mjs';

test.after(closeBrowser);

const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [], catalogs: ['main'] };
const TREE = { catalogs: [{ fqn: 'main', level: 'catalog', in: true, reason: '', children: [{ fqn: 'main.s', level: 'schema', in: true, reason: '', children: [{ fqn: 'main.s.orders', level: 'table', in: true, reason: '', children: [] }, { fqn: 'main.s.items', level: 'table', in: true, reason: '', children: [] }] }] }] };
const mount = (app) => {
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: [{ name: 'main', schemas: 1, tables: 1 }] }));
  app.post('/api/inspire/scope/classify', (_req, res) => res.json(TREE));
  app.post('/api/inspire/domains/propose', (_req, res) => res.json({ domains: [{ name: 'Sales', tables: ['main.s.orders', 'main.s.items'], subdomains: [] }] }));
};
const next = (dialog) => dialog.getByRole('button', { name: 'Next', exact: true });

test('GI-5 1a: every wizard step title and step pill has an svg icon, and every choice card has one', async () => {
  const ui = await openUi('choose', EMPTY, '', { mount });
  try {
    await ui.page.locator('[data-start-new]').first().click();
    const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.waitFor({ timeout: 15000 });
    await dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Example Co');
    const seen = new Set();
    for (let i = 0; i < 8; i += 1) {
      const step = await dialog.locator('[data-wiz-step]').first().getAttribute('data-wiz-step');
      seen.add(step);
      assert.equal(await dialog.locator('[data-wiz-heading] svg').count(), 1, `step ${step}: title has one icon`);
      const pills = dialog.locator('ol[aria-label="Steps"] li');
      assert.equal(await pills.locator('svg').count(), await pills.count(), `step ${step}: one icon per pill`);
      if (step === 'path') {
        assert.equal(await dialog.locator('[data-wiz-path] svg').count(), 2, 'path cards');
        await dialog.locator('[data-wiz-path="discover"]').click();
      }
      if (step === 'data') {
        await dialog.locator('[data-wiz-kind="find"]').click();
        assert.equal(await dialog.locator('[data-wiz-kind] svg').count(), 2, 'kind cards');
        assert.equal(await dialog.locator('[data-option-card]').count(), await dialog.locator('[data-option-card] svg:not([data-option-check])').count(), 'scope cards');
        assert.ok(await dialog.locator('[data-option-card]').count() >= 2, 'scope cards shown');
      }
      if (!(await next(dialog).count())) break;
      await until(async () => !(await next(dialog).isDisabled()), 'Next on', 20000);
      await next(dialog).click();
      await until(async () => (await dialog.locator('[data-wiz-step]').first().getAttribute('data-wiz-step')) !== step, 'next step shows', 20000);
    }
    assert.ok(seen.size >= 5, `walked ${[...seen]}`);
  } finally { await ui.close(); }
});

test('GI-5 1b: every run card of the Plan step has one svg icon', async () => {
  const mountPlan = (app) => app.post('/api/inspire/plan/sort', (_req, res) => res.json(PLAN));
  const ui = await openUi('wizStep', {}, '&step=plan', { mount: mountPlan, init: (page) => page.addInitScript(() => { window.__WIZ_DRAFT__ = { businessName: 'Example Co', dataChoice: 'find', catalogs: ['main'] }; }) });
  try {
    const runs = ui.page.locator('[data-wiz-step="plan"] [data-plan-run]');
    await runs.first().waitFor({ timeout: 15000 });
    for (let i = 0; i < await runs.count(); i += 1) assert.equal(await runs.nth(i).locator('svg').count(), 1, `run ${i + 1}`);
  } finally { await ui.close(); }
});

test('GI-5 2: each use case row, the reader title and each domain tile show [data-domain-icon] = iconFor(domain)', async () => {
  const ui = await openUi('results', { ...REVIEW_STATE, results: REVIEW_RESULTS }, '', { mount: (app) => app.get('/api/showcase', (_req, res) => res.json({})) });
  const { page } = ui;
  try {
    const rows = page.getByRole('region', { name: 'Use case list' }).locator('[data-use-case-row]');
    await rows.first().waitFor({ timeout: 15000 });
    for (let i = 0; i < await rows.count(); i += 1) {
      const domain = (await rows.nth(i).locator('[data-row-domain] bdi').first().innerText()).trim();
      const icon = rows.nth(i).locator('[data-domain-icon]');
      assert.equal(await icon.count(), 1, `row ${i} icon`);
      assert.equal(await icon.getAttribute('data-domain-icon'), iconFor(domain));
      assert.equal(await icon.evaluate((el) => (el.tagName.toLowerCase() === 'svg' ? 1 : el.querySelectorAll('svg').length)), 1);
    }
    const reader = await openReader(page, rows.first());
    const head = page.locator('[data-review-reader] [data-domain-icon]');
    assert.equal(await head.count() >= 1, true, 'reader title icon');
    const domain = (await rows.first().locator('[data-row-domain] bdi').first().innerText()).trim();
    assert.equal(await head.first().getAttribute('data-domain-icon'), iconFor(domain));
    assert.ok(reader);
    await page.getByRole('button', { name: 'Close the reader' }).click();
    const tiles = page.locator('[data-domain-tile]');
    assert.ok(await tiles.count() >= 1, 'domain tiles');
    for (let i = 0; i < await tiles.count(); i += 1) {
      const name = (await tiles.nth(i).getAttribute('data-domain-tile'));
      assert.equal(await tiles.nth(i).locator('[data-domain-icon]').getAttribute('data-domain-icon'), iconFor(name));
    }
  } finally { await ui.close(); }
});

test('GI-5 3: the keyword table is defined once, in iconWords.js', () => {
  const src = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'src');
  const hits = execFileSync('grep', ['-rn', 'const WORDS', src], { encoding: 'utf8' }).trim().split('\n');
  assert.equal(hits.length, 1, hits.join('\n'));
  assert.match(hits[0], /lib\/iconWords\.js:/);
});
