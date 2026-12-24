// REQ-457 (FX-52, W18a D51): a use case with no calculated value shows "No value yet" and a Calculate button in the Build wizard's value panel.
// Inspire's own estimate (totals status "estimated" with nothing saved) is not a calculated value, so it does not hide the prompt.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser, openUi, totalsQueryMissing } from './uiSupport.mjs';
import { PLAN, fakeYearly } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const ME = { me: { userName: ['owner', 'example.com'].join('@'), displayName: 'Owner' } };
const ID = 'N01-U01';
const totalsOf = (e) => ({ run: { totals: [], n: 1, n_calculated: 0, n_estimated: 0, n_none: 0, n_measured: 0, by_verb: [] }, use_cases: { [ID]: e } });
const mountWith = (totals) => (app) => {
  app.get('/api/inspire/value/totals', (req, res) => totalsQueryMissing(req, res) || res.json(totals));
  app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: {} }));
  app.post('/api/inspire/value/case-plan', (_req, res) => res.json({ plan: PLAN }));
  app.post('/api/inspire/value/preview', (req, res) => res.json({ yearly: fakeYearly(req.body) }));
};

for (const [name, entry] of [['no estimate', { status: 'none', verb: '', amount: null, currency: '' }],
  ["Inspire's own estimate", { status: 'estimated', verb: 'REDUCE COST', amount: 120000, currency: 'USD' }],
  ['an out-of-date estimate', { status: 'not_estimated', stale: true, reason: 'Old', verb: '', amount: null, currency: '' }]]) {
  test(`uncalculated (${name}): "No value yet" and Calculate, which opens the dialog; no Edit`, async () => {
    const ui = await openUi('valuePanel', ME, '', { mount: mountWith(totalsOf(entry)) });
    try {
      const panel = ui.page.locator('[data-mvp-value]');
      await panel.waitFor({ timeout: 15000 });
      await panel.getByText('No value yet', { exact: true }).waitFor({ timeout: 15000 });
      assert.equal(await panel.getByRole('button', { name: 'Edit', exact: true }).count(), 0);
      await panel.getByRole('button', { name: /Calculate/ }).first().click();
      await ui.page.getByRole('dialog', { name: /^Calculating Value at Stake for / }).waitFor();
      assert.deepEqual(ui.pageErrors, []);
    } finally { await ui.close(); }
  });
}

const STALE_REVIEW = { approved: true, accepted_amount: 90000 };
const savedAnswer = (calculated, review = STALE_REVIEW) => ({ [ID]: { version: 1, answers: { shape: 2, calculated, plan: { ...PLAN, review } },
  yearly: { ...fakeYearly({ plan: PLAN, answers: { drivers: {}, excluded_groups: [] } }), calculated, total: { unit: 'USD', amount: 900000 }, verb: 'REDUCE COST' } } });
const ESTIMATED = { status: 'estimated', verb: 'REDUCE COST', amount: 900000, currency: 'USD' };
for (const [name, entry, review] of [['a review of another amount', ESTIMATED, STALE_REVIEW],
  ['the server counting it estimated while the saved review covers it', ESTIMATED, { approved: true, accepted_amount: 900000 }]]) {
  test(`REQ-1572 (${name}): the Build MVP value box is a provisional estimate, never Reviewed, the same as the totals count of 0 reviewed`, async () => {
    const totals = totalsOf(entry);
    const ui = await openUi('valuePanel', ME, '', { mount: (app) => { app.get('/api/inspire/value/answers', (_req, res) => res.json({ answers: savedAnswer(true, review) })); mountWith(totals)(app); } });
    try {
      const panel = ui.page.locator('[data-mvp-value]');
      await panel.waitFor({ timeout: 15000 });
      await panel.getByText(/Provisional|Reviewed/).first().waitFor({ timeout: 15000 }).catch(async (e) => { throw new Error((await panel.innerText()) + String(e)); });
      assert.equal(await panel.getByText(/Reviewed calculation/i).count(), 0, 'no Reviewed label while the totals count 0 reviewed');
      assert.equal(totals.run.n_calculated, 0);
    } finally { await ui.close(); }
  });
}
