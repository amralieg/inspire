import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { mountWizard, openCard, openWizard, goTo } from './valueWizardSupport.mjs';

test.after(closeBrowser);

test('REQ-451: every number input on the cost page and the ramp page shows its unit beside it', async () => {
  const { ui, card, page } = await openCard(mountWizard());
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'economics:cost');
    const cost = await dialog.locator('[data-wizard-page="economics:cost"] label:has(input[type=number])').evaluateAll((ls) => ls
      .map((l) => ({ name: l.querySelector('input').getAttribute('aria-label'), unit: (l.querySelector('[data-param-unit]')?.textContent || '').trim() })));
    assert.equal(cost.length, 2, 'two cost boxes');
    assert.deepEqual(cost.filter((c) => !c.unit).map((c) => c.name), [], 'every cost box has a unit');
    assert.match(cost[0].unit, /^[A-Z]{3}$/, 'the build cost is in the run currency');
    assert.match(cost[1].unit, /^[A-Z]{3} per year$/, 'the run cost is in the run currency per year');
    await goTo(dialog, 'economics:ramp');
    const ramp = await dialog.locator('[data-wizard-page="economics:ramp"] label:has(input[type=number])').evaluateAll((ls) => ls
      .map((l) => (l.querySelector('[data-param-unit]')?.textContent || '').trim()));
    assert.ok(ramp.length >= 3, 'the yearly shares are listed');
    assert.deepEqual(ramp.filter((u) => u !== '%'), [], 'every share box says %');
  } finally { await ui.close(); }
});
