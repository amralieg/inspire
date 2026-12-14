// REQ-803: a catalog row never spins on Checking access once its schemas are known, a wait settles it with a plain Try again, and Next unlocks
// from a ticked schema while another catalog is still unprobed.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi } from './uiSupport.mjs';

test.after(closeBrowser);

const withDraft = (draft) => ({ init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, draft) });
const mount = (schemas) => (app) => {
  app.get('/api/catalogs', (_req, res) => res.json({ catalogs: [{ name: 'alpha', readable: true, inspire_readable: null }, { name: 'beta', readable: true, inspire_readable: null }], truncated: false }));
  app.get('/api/catalogs/:catalog/schemas', (req, res) => res.json({ schemas: (schemas[req.params.catalog] || []).map((s) => ({ name: s.name, full_name: `${req.params.catalog}.${s.name}`, readable: true, inspire_readable: s.ok })) }));
};
const open = (schemas) => openUi('wizStep', {}, '&step=data', { mount: mount(schemas), ...withDraft({ dataChoice: 'choose' }) });

test('REQ-803: opening a catalog settles its row from the schemas (accessible one: Partly accessible; none: No access)', async () => {
  const ui = await open({ alpha: [{ name: 'sales', ok: true }, { name: 'hr', ok: false }], beta: [{ name: 'x', ok: false }] });
  try {
    const step = ui.page.locator('[data-wiz-step="data"]');
    const alpha = step.locator('tr[data-grid-row="alpha"]');
    await alpha.getByText('Checking access').waitFor({ timeout: 15000 });
    await step.getByRole('button', { name: /Expand alpha/i }).click();
    await alpha.getByText(/Partly accessible/).waitFor({ timeout: 5000 });
    assert.equal(await alpha.getByText('Checking access').count(), 0);
    await step.getByRole('button', { name: /Expand beta/i }).click();
    await step.getByRole('button', { name: /^Show 1 catalog you cannot read$/ }).waitFor({ timeout: 5000 });
    assert.equal(await step.locator('tr[data-grid-row="beta"]').count(), 0, 'beta moved behind the no-access fold');
  } finally { await ui.close(); }
});

test('REQ-803: a probe that never answers settles to Could not check access with Try again, and Next unlocks from a ticked schema', async () => {
  const ui = await open({ alpha: [{ name: 'sales', ok: true }] });
  try {
    const step = ui.page.locator('[data-wiz-step="data"]');
    const beta = step.locator('tr[data-grid-row="beta"]');
    await beta.getByText('Checking access').waitFor({ timeout: 15000 });
    await beta.getByText('Could not check access').waitFor({ timeout: 15000 });
    assert.equal(await beta.getByRole('button', { name: 'Try again' }).count(), 1);
    await step.getByRole('button', { name: /Expand alpha/i }).click();
    await step.getByRole('checkbox', { name: 'alpha.sales', exact: true }).check();
    await ui.page.locator('output[aria-label="Step ready"]', { hasText: 'yes' }).waitFor({ state: 'attached', timeout: 15000 });
  } finally { await ui.close(); }
});

// C68-DATA-ACCESS-ALL / C68-DATA-EXPAND-SCHEMAS: a listing that came back unprobed (inspire_readable null on 45 catalogs) asks the read check in batches,
// so no row reads Could not check access while that route answers; Expand lists the schemas within 10 s.
const MANY = Array.from({ length: 45 }, (_, i) => `cat${String(i).padStart(2, '0')}`);
const manyWorld = (check) => (app) => {
  app.get('/api/catalogs', (_req, res) => res.json({ catalogs: MANY.map((name) => ({ name, readable: true, inspire_readable: null })), truncated: false }));
  app.get('/api/catalogs/:catalog/schemas', (req, res) => res.json({ schemas: [{ name: 'sales', full_name: `${req.params.catalog}.sales`, readable: true, inspire_readable: true }] }));
  app.post('/api/access-request/check', check);
};
const manyUi = (check) => openUi('wizStep', {}, '&step=data', { mount: manyWorld(check), ...withDraft({ dataChoice: 'choose' }) });

test('C68-DATA-ACCESS-ALL: with a check route that answers, no catalog shows Could not check access, and Expand lists its schemas within 10 s', async () => {
  const batches = [];
  const ui = await manyUi((req, res) => { batches.push(req.body.objects.length); res.json({ results: req.body.objects.map((o) => ({ full_name: o.full_name, readable: true })) }); });
  try {
    const step = ui.page.locator('[data-wiz-step="data"]');
    await step.locator('tr[data-grid-row="cat00"]').getByText('Accessible').waitFor({ timeout: 10000 });
    await step.locator('tr[data-grid-row="cat44"]').getByText('Accessible').waitFor({ timeout: 10000 });
    await ui.page.waitForTimeout(10000); // past the 8 s settle
    assert.equal(await step.getByText('Could not check access').count(), 0);
    assert.equal(await step.getByText('Checking access').count(), 0);
    assert.deepEqual(batches.sort((a, b) => b - a), [20, 20, 5], 'one call per 20 catalogs, not one per catalog');
    const t0 = Date.now();
    await step.getByRole('button', { name: /Expand cat07/i }).click();
    await step.getByRole('checkbox', { name: 'cat07.sales', exact: true }).waitFor({ timeout: 10000 });
    assert.ok(Date.now() - t0 < 10000);
  } finally { await ui.close(); }
});

test('C68-DATA-ACCESS-ALL must-keep: a check route that fails still shows Could not check access with Try again', async () => {
  const ui = await manyUi((_req, res) => res.status(500).json({ error: 'down' }));
  try {
    const step = ui.page.locator('[data-wiz-step="data"]');
    await step.locator('tr[data-grid-row="cat00"]').getByText('Could not check access').waitFor({ timeout: 25000 });
    assert.equal(await step.locator('tr[data-grid-row="cat00"]').getByRole('button', { name: 'Try again' }).count(), 1);
  } finally { await ui.close(); }
});
