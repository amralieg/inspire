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
