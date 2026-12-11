// REQ-451: every number in the value dialog shows its unit. The Value story parameter table has a unit beside each number input.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { openCard, openFolds, openWizard } from './valueWizardSupport.mjs';
import { FACTOR_PLAN, goTo507, mountReq507 } from './req507Support.mjs';

test.after(closeBrowser);

test('REQ-451: every number input on the Value story parameters has a unit beside it', async () => {
  const { ui, card, page } = await openCard(mountReq507({ plan: FACTOR_PLAN }));
  try {
    const dialog = await openWizard(page, card);
    await goTo507(dialog, 'story:params');
    await openFolds(dialog, 'story:params');
    const rows = await dialog.locator('[data-wizard-page="story:params"] li[data-param]').evaluateAll((lis) => lis
      .map((li) => ({ id: li.getAttribute('data-param'), inputs: li.querySelectorAll('input[type=number]').length, unit: (li.querySelector('[data-param-unit]')?.textContent || '').trim() }))
      .filter((r) => r.inputs > 0));
    assert.ok(rows.length >= 5, `number inputs found: ${rows.length}`);
    assert.deepEqual(rows.filter((r) => !r.unit).map((r) => r.id), [], 'every number input has a unit');
    const unitOf = Object.fromEntries(rows.map((r) => [r.id, r.unit]));
    assert.equal(unitOf.ramp_pct, '%');
    assert.match(unitOf.build_cost, /^[A-Z]{3}$/);
  } finally { await ui.close(); }
});

test('REQ-451: the build cost and run cost boxes show their currency beside the number', async () => {
  const { ui, card, page } = await openCard(mountReq507({ plan: FACTOR_PLAN }));
  try {
    const dialog = await openWizard(page, card);
    await goTo507(dialog, 'economics:cost');
    const units = await dialog.locator('[data-wizard-page="economics:cost"] label').evaluateAll((ls) => ls
      .filter((l) => l.querySelector('input[type=number]'))
      .map((l) => (l.querySelector('[data-cost-unit]')?.textContent || '').trim()));
    assert.equal(units.length, 2);
    for (const u of units) assert.match(u, /^[A-Z]{3}$/, 'each cost box names its currency');
  } finally { await ui.close(); }
});
