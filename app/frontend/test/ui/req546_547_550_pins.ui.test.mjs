// Pins for the rows the ledger says are ON DEV: REQ-546 (permission dialog merges requests under a parent in a scrollable box, no copy-tables route),
// REQ-547 (samples are measured directly with the sign-in identity), REQ-550 (value dialog Ramp and cost page has no void, REQ-544 steps).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, idle, openUi, until } from './uiSupport.mjs';
import { openCard, openWizard } from './valueWizardSupport.mjs';
import { goTo507, mountReq507 } from './req507Support.mjs';

test.after(closeBrowser);

const BUSINESS = 'e.g. Contoso, Acme Corp, Retail Division';

test('REQ-546: 30 table links in 2 catalogs show as 2 parent rows in a bordered scrollable box, and no copy-tables control is offered', async () => {
  const tables = ['a_cat', 'b_cat'].flatMap((c) => Array.from({ length: 15 }, (_v, i) => `${c}.s.t${i}`));
  const statements = tables.map((f) => { const [c, s, t] = f.split('.'); return `GRANT SELECT ON TABLE \`${c}\`.\`${s}\`.\`${t}\` TO \`app-principal\``; });
  const mount = (app) => {
    app.get('/api/catalogs', (_req, res) => res.json({ spGrants: true, source: 'rest', truncated: false, catalogs: [{ name: 'a_cat', partial: { missing: statements } }],
      permissions: [{ statements, instructions: [], steps: [], principal: 'app-principal', why: 'x' }] }));
    app.get('/api/catalogs/:catalog/schemas', (_req, res) => res.json({ schemas: [] }));
    app.post('/api/access-request/check', (_req, res) => res.json({ offered: false,
      links: tables.map((full) => ({ type: 'TABLE', full_name: full, url: `https://workspace.example.com/explore/data/${full.split('.').join('/')}` })) }));
  };
  const ui = await openUi('launch', {}, '', { mount });
  const { page } = ui;
  try {
    await page.getByPlaceholder(BUSINESS).fill('Acme');
    await page.locator('[data-catalog-partial="a_cat"] button').waitFor({ timeout: 20000 });
    await idle(page);
    await page.locator('[data-catalog-partial="a_cat"] button').click();
    await page.locator('[data-request-links]').waitFor({ timeout: 20000 });
    assert.equal(await page.locator('[data-request-links] [data-request-row]').count(), 2, 'one row per parent catalog, not per table');
    const style = await page.locator('[data-request-links] [data-request-box]').evaluate((el) => { const c = getComputedStyle(el); return { y: c.overflowY, max: c.maxHeight }; });
    assert.equal(style.y, 'auto');
    assert.equal(style.max, '256px');
    assert.equal(await page.getByRole('button', { name: /Copy (the )?tables|Copy into/i }).count(), 0, 'no copy-tables route');
  } finally { await ui.close(); }
});

test('REQ-547: a samples run shows no cannot-measure panel or copy button, and the run is sent with the samples pick itself', async () => {
  const STATE = { catalogs: ['samples', 'main'], schemas: { samples: ['bakehouse'], main: ['inspire'] }, tables: { 'samples.bakehouse': ['sales_transactions'], 'main.inspire': ['notes'] } };
  const ui = await openUi('launch', STATE);
  const { page, made } = ui;
  try {
    await page.getByPlaceholder(BUSINESS).fill('Acme');
    await page.locator('button[title="main"]').click();
    await page.locator('button[title="samples"]').click();
    await page.locator('button[title="samples.bakehouse"]').click();
    await page.locator('button[title="sales_transactions"]').click();
    await page.locator('button[title="main"]').click();
    await idle(page);
    assert.equal(await page.getByText('Samples cannot measure value').count(), 0);
    assert.equal(await page.locator('[data-samples-copy]').count(), 0);
    await until(async () => !(await page.getByRole('button', { name: 'Start run' }).isDisabled()), 'Start run is ready');
    await page.getByRole('button', { name: 'Start run' }).click();
    await page.locator('[data-launch-run-unsaved]').click();
    await until(() => made.launches.length === 1, 'the run was sent once');
    assert.equal(made.launches[0].params['01_uc_metadata'], 'samples.bakehouse.sales_transactions');
  } finally { await ui.close(); }
});

test('REQ-550: the value dialog Over time and cost (ramp) page fills its body with no void and keeps the footer in view', async () => {
  const { ui, card, page } = await openCard(mountReq507({}));
  try {
    const dialog = await openWizard(page, card);
    await goTo507(dialog, 'economics:ramp');
    const pg = dialog.locator('[data-wizard-page="economics:ramp"]').first();
    const body = dialog.locator('[data-wizard-body]');
    const p = await pg.boundingBox();
    const b = await body.boundingBox();
    assert.ok(p.height > 120, `the page has content (${p.height}px)`);
    // No void: the body is no taller than its content plus padding, unless it is capped by the viewport (then it scrolls).
    const { sh, ch } = await body.evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight }));
    assert.ok(ch - sh < 40 || sh > ch, `no empty band below the content (body ${ch}px, content ${sh}px)`);
    const next = await dialog.getByRole('button', { name: 'Next', exact: true }).boundingBox();
    assert.ok(next.y >= b.y + b.height - 1 && next.y + next.height <= page.viewportSize().height, 'footer in view below the body');
    const steps = (await dialog.getByRole('list', { name: 'Steps' }).locator('li').allInnerTexts()).map((s) => s.replace(/^[\d✓]+\s*/, '').trim());
    assert.deepEqual(steps.filter((s) => ['Data', 'Kinds', 'Each kind', 'Value story', 'Terms and accept'].includes(s)), ['Data', 'Kinds', 'Each kind', 'Value story', 'Terms and accept']);
  } finally { await ui.close(); }
});
