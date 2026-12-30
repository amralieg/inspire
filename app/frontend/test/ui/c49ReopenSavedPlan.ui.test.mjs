// REQ-544, REQ-435 (C47-CUJ-B-BUG-18): a calculated value reopens with the plan it was saved with, so Terms shows the saved number; no new case plan is asked.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { PLAN, fakeYearly, goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const ANSWERS = { shape: 2, currency: 'USD', attribution_pct: 100, grouping: 'region', calculated: true, plan: { ...PLAN, likely_value: { amount: 250000, currency: 'USD', reason: 'fits the volume' } },
  drivers: { risk_avoided: { on: true, inputs: { reduction_pct: 60 } }, time_saved: { on: false, inputs: {} }, revenue_uplift: { on: false, inputs: {} } } };
const SAVED = { version: 2, answers: ANSWERS, yearly: fakeYearly({ plan: ANSWERS.plan, answers: ANSWERS }, { calculated: true }) };
const OTHER = { ...PLAN, drivers: PLAN.drivers.map((d) => ({ ...d, label: `Other ${d.id}`, asks: d.asks.map((a) => (a.source === 'estimate' ? { ...a, default: 999 } : a)) })) };

test('C47-CUJ-B-BUG-18: C49: reopening a calculated value uses the saved plan, not a new case plan', async () => {
  const plans = [];
  const { ui, card, page } = await openCard(mountWizard({ plans, saved: SAVED, planReply: { plan: OTHER } }));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'terms');
    const total = SAVED.yearly.total.amount;
    const body = (await dialog.innerText()).replace(/\s+/g, ' ');
    assert.equal(plans.length, 0, 'no case-plan request on reopen');
    assert.match(body, /Losses avoided/);
    assert.doesNotMatch(body, /Other risk_avoided/);
    assert.ok(body.includes(`$${total / 1000}K`), `Terms shows the saved total ${total}: ${body.slice(0, 400)}`);
  } finally { await ui.close(); }
});
