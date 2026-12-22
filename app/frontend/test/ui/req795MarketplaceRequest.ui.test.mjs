import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { openCard, openWizard } from './valueWizardSupport.mjs';
import { FACTOR_PLAN, goTo507, mountReq507 } from './req507Support.mjs';

test.after(closeBrowser);

const LISTING = { id: 'l1', name: 'Consumer price index', provider: 'Open Stats', state: 'request_access', url: 'https://workspace.example.com/marketplace/consumer/listings/l1' };

function mount(calls, answer) {
  const base = mountReq507({ calls, plan: FACTOR_PLAN });
  return (app) => {
    app.get('/api/inspire/value/marketplace', (_req, res) => res.json({ listings: [LISTING] }));
    app.post('/api/inspire/value/marketplace/request', (req, res) => { calls.push({ route: 'marketplace-request', body: req.body }); res.json(answer); });
    base(app);
  };
}

async function toSources(dialog) {
  await goTo507(dialog, 'macro:offer');
  await dialog.getByRole('button', { name: 'Where does the data come from?' }).click();
  await dialog.locator('[data-marketplace-listing="l1"]').waitFor();
}

test('REQ-795: Request Access calls the request route and does not open Databricks', async () => {
  const calls = [];
  const { ui, card, page } = await openCard(mount(calls, { sent: true, url: LISTING.url }));
  try {
    const dialog = await openWizard(page, card);
    await toSources(dialog);
    const popups = [];
    page.on('popup', (p) => popups.push(p.url()));
    await dialog.locator('[data-marketplace-request="l1"]').click();
    await dialog.getByText('Access requested').waitFor();
    assert.deepEqual(calls.filter((c) => c.route === 'marketplace-request').map((c) => c.body.listing_id), ['l1']);
    assert.deepEqual(popups, []);
  } finally { await ui.close(); }
});

test('REQ-795: a refused request shows the reason and the listing page link', async () => {
  const calls = [];
  const { ui, card, page } = await openCard(mount(calls, { sent: false, reason: 'Terms must be accepted.', url: LISTING.url }));
  try {
    const dialog = await openWizard(page, card);
    await toSources(dialog);
    await dialog.locator('[data-marketplace-request="l1"]').click();
    await dialog.locator('[data-marketplace-refused="l1"]').waitFor();
    assert.match(await dialog.locator('[data-marketplace-refused="l1"]').innerText(), /Terms must be accepted/);
    assert.equal(await dialog.locator('[data-marketplace-refused="l1"] a').getAttribute('href'), LISTING.url);
  } finally { await ui.close(); }
});
