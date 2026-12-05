// REQ-796/REQ-799: a no-access wizard grid row gets Try again beside Request. It only re-checks the read (never sends a request).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, until } from './uiSupport.mjs';

test.after(closeBrowser);

const STILL = 'Still no access. Try again after the owner grants it.';
const withDraft = (draft) => ({ init: (page) => page.addInitScript((d) => { window.__WIZ_DRAFT__ = d; }, draft) });
const world = (seen, granted) => (app) => {
  app.get('/api/catalogs', (_req, res) => res.json({ catalogs: [{ name: 'alpha', readable: true, inspire_readable: true }, { name: 'locked', readable: false, inspire_readable: false }], truncated: false }));
  app.post('/api/access-request', (req, res) => { seen.sent.push(req.body); res.json({ results: req.body.objects.map((o) => ({ full_name: o.full_name, sent: true })) }); });
  app.post('/api/access-request/check', (req, res) => { seen.checked.push(req.body); res.json({ results: req.body.objects.map((o) => ({ full_name: o.full_name, readable: granted })) }); });
};
const open = async (seen, granted) => {
  const ui = await openUi('wizStep', {}, '&step=find', { mount: world(seen, granted), ...withDraft({ catalogs: [] }) });
  const step = ui.page.locator('[data-wiz-step="find"]');
  await step.getByRole('table').waitFor({ timeout: 15000 });
  await step.getByRole('button', { name: /^Show \d+ catalogs? you cannot read$/ }).click();
  await step.getByRole('button', { name: /Request Access/ }).click();
  const row = step.locator('tr[data-grid-row="locked"]');
  await row.getByRole('button', { name: 'Try again' }).waitFor({ timeout: 15000 });
  return { ui, step, row };
};

test('REQ-799: a no-access grid row gets Try again after Request, and a readable answer turns it Accessible', async () => {
  const seen = { sent: [], checked: [] };
  const { ui, row } = await open(seen, true);
  try {
    await row.getByRole('button', { name: 'Try again' }).click();
    await row.getByText('Accessible').waitFor({ timeout: 15000 });
    assert.deepEqual(seen.checked, [{ objects: [{ type: 'CATALOG', full_name: 'locked' }] }]);
    assert.equal(seen.sent.length, 1, 'Try again sends no second request');
    assert.equal(await row.getByRole('checkbox').count(), 1);
  } finally { await ui.close(); }
});

test('REQ-799: a not-readable answer leaves the row in No access with the Still-no-access line', async () => {
  const seen = { sent: [], checked: [] };
  const { ui, row } = await open(seen, false);
  try {
    await row.getByRole('button', { name: 'Try again' }).click();
    await until(() => seen.checked.length === 1, 'the check ran');
    await row.getByText(STILL).waitFor({ timeout: 15000 });
    assert.doesNotMatch(await row.innerText(), /Accessible/); // still locked; the row keeps reading Request sent
    assert.equal(await row.getByRole('checkbox').count(), 0);
  } finally { await ui.close(); }
});

// C38-C11r1r1-01: catalogs the person reads whose App probe has not answered (inspire_readable null) are listed with Checking access,
// never folded into "Show N catalogs you cannot read" with nothing else on show.
test('C38-C11r1r1-01: unprobed readable catalogs show as rows before the probe answers, not behind the cannot-read fold', async () => {
  const mount = (app) => app.get('/api/catalogs', (_req, res) => res.json({ catalogs: [
    { name: 'alpha', readable: true, inspire_readable: null }, { name: 'beta', readable: true, inspire_readable: null }, { name: 'locked', readable: false, inspire_readable: false }], truncated: false }));
  const ui = await openUi('wizStep', {}, '&step=find', { mount, ...withDraft({ catalogs: [] }) });
  try {
    const step = ui.page.locator('[data-wiz-step="find"]');
    await step.getByRole('table').waitFor({ timeout: 15000 });
    await step.locator('tr[data-grid-row="alpha"]').getByText('Checking access').waitFor({ timeout: 15000 });
    await step.locator('tr[data-grid-row="beta"]').waitFor({ timeout: 15000 });
    await step.getByRole('button', { name: 'Show 1 catalog you cannot read' }).waitFor({ timeout: 15000 });
  } finally { await ui.close(); }
});

// C42b: a schema ticked under a catalog still on Checking access counts as picked: the counts line reads it and Next turns on.
test('C42b: ticking a schema under a Checking access catalog counts it as picked and enables Next', async () => {
  const mount = (app) => {
    app.get('/api/catalogs', (_req, res) => res.json({ catalogs: [{ name: 'alpha', readable: true, inspire_readable: null }], truncated: false }));
    app.get('/api/catalogs/:catalog/schemas', (req, res) => res.json({ schemas: [{ name: 'sales', full_name: `${req.params.catalog}.sales`, readable: true, inspire_readable: true }] }));
  };
  const ui = await openUi('wizStep', {}, '&step=data', { mount, ...withDraft({ dataChoice: 'choose' }) });
  try {
    const step = ui.page.locator('[data-wiz-step="data"]');
    await step.locator('tr[data-grid-row="alpha"]').getByText('Checking access').waitFor({ timeout: 15000 });
    await step.getByRole('button', { name: /Expand alpha/i }).click();
    await step.getByRole('checkbox', { name: 'alpha.sales', exact: true }).check();
    await ui.page.locator('output[aria-label="Step ready"]', { hasText: 'yes' }).waitFor({ state: 'attached', timeout: 15000 });
    assert.doesNotMatch(await step.innerText(), /Nothing picked yet/);
  } finally { await ui.close(); }
});
