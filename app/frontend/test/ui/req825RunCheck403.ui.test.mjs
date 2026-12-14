// REQ-825 REQ-826: a run check answered 403 with the tables the App cannot read still shows the Data step's access note.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';
import { WIZ_TITLE } from '../../src/lib/startWizard.js';

test.after(closeBrowser);

const NAMES = ['alpha', 'beta'];
const EMPTY = { sessions: [], portfolioRuns: [{ runs: '0', businesses: '0' }], portfolioUseCases: [], portfolioMvps: [] };
const mount = (app) => {
  app.get('/api/inspire/value/totals', (_req, res) => res.json({ runs: [], all: { totals: [], n: 0 }, truncated: false, cap: 20 }));
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: NAMES.map((name) => ({ name, schemas: 1, tables: 3 })) }));
  app.post('/api/run/check', (_req, res) => res.status(403).json({ error: 'You cannot read 2 tables', unreadable: ['c.s.t1', 'c.s.t2'] }));
};

// the run check lives in StartWizard, so the test drives the real wizard to the Data step (as req803RunCheckInflight does)
test('REQ-825 REQ-826: a 403 run check shows the access note naming the unreadable tables and blocks Next', async () => {
  const ui = await openUi('choose', { ...EMPTY, catalogs: NAMES }, '&demo=1', { mount });
  try {
    await ui.page.locator('[data-start-new]').first().click();
    const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.waitFor({ timeout: 15000 });
    const next = dialog.getByRole('button', { name: 'Next', exact: true });
    await dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Example Co');
    await next.click();
    await dialog.locator('[data-wiz-path="discover"]').click();
    await next.click();
    const step = dialog.locator('[data-wiz-step="data"]');
    await step.waitFor();
    await step.locator('[data-wiz-kind="choose"]').click();
    await step.getByRole('checkbox', { name: 'alpha', exact: true }).check({ timeout: 15000 });
    const note = dialog.locator('[data-data-access-note]');
    await note.waitFor({ timeout: 15000 });
    const text = await note.innerText();
    assert.match(text, /c\.s\.t1/);
    assert.match(text, /c\.s\.t2/);
    assert.match(text, /Request Access first, or choose other tables/);
    assert.equal(await next.isDisabled(), true, 'Next is blocked while tables cannot be read');
  } finally { await ui.close(); }
});

// C70-READREFUSAL-WORDING: the 403's table is marked not readable in the grid (no green Accessible tick), the server's refusal text shows in view at 1280x800, and the step stops waiting on a green row.
const WORDING = "You can't read 1 source table; ask the owner for SELECT";
const mountRefusal = (app) => { // the first matching route wins, so this does not reuse mount()
  app.get('/api/inspire/value/totals', (_req, res) => res.json({ runs: [], all: { totals: [], n: 0 }, truncated: false, cap: 20 }));
  app.get('/api/inspire/scope/counts', (_req, res) => res.json({ catalogs: NAMES.map((name) => ({ name, schemas: 1, tables: 1 })) }));
  app.get('/api/catalogs/:catalog/schemas', (req, res) => res.json({ schemas: [{ name: 's', full_name: `${req.params.catalog}.s`, readable: true, inspire_readable: true }] }));
  app.get('/api/tables/:catalog/:schema', (req, res) => res.json({ tables: [{ name: 't1', full_name: `${req.params.catalog}.s.t1`, readable: true, inspire_readable: true }], count: 1, metric_views: [] }));
  app.post('/api/run/check', (_req, res) => res.status(403).json({ error: WORDING, unreadable: ['alpha.s.t1'] }));
};
test('C70-READREFUSAL-WORDING: a 403 with unreadable [t] marks t not readable and shows the refusal in view', async () => {
  const ui = await openUi('choose', { ...EMPTY, catalogs: NAMES }, '&demo=1', { mount: mountRefusal });
  try {
    await ui.page.setViewportSize({ width: 1280, height: 800 });
    await ui.page.locator('[data-start-new]').first().click();
    const dialog = ui.page.getByRole('dialog', { name: WIZ_TITLE });
    await dialog.waitFor({ timeout: 15000 });
    const next = dialog.getByRole('button', { name: 'Next', exact: true });
    await dialog.getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division').fill('Example Co');
    await next.click();
    await dialog.locator('[data-wiz-path="discover"]').click();
    await next.click();
    const step = dialog.locator('[data-wiz-step="data"]');
    await step.waitFor();
    await step.locator('[data-wiz-kind="choose"]').click();
    await step.getByRole('button', { name: 'Expand alpha', exact: true }).click({ timeout: 15000 });
    await step.getByRole('button', { name: 'Expand alpha.s', exact: true }).click({ timeout: 15000 });
    await step.getByRole('checkbox', { name: 'alpha.s.t1', exact: true }).check({ timeout: 15000 });
    const note = dialog.locator('[data-data-access-note]');
    await note.waitFor({ timeout: 15000 });
    assert.match(await note.innerText(), /ask the owner for SELECT/, 'the server refusal text is in the note');
    const box = await note.boundingBox();
    assert.ok(box && box.y >= 0 && box.y + box.height <= 800, 'the refusal is inside the 1280x800 viewport');
    const row = step.locator('[data-grid-row="alpha.s.t1"]');
    assert.notEqual(await row.getAttribute('data-grid-state'), 'ok', 'the refused table is not green');
    assert.equal(await row.getByText('Accessible', { exact: true }).count(), 0, 'no Accessible tick on the refused table');
    assert.equal(await next.isDisabled(), true);
  } finally { await ui.close(); }
});
