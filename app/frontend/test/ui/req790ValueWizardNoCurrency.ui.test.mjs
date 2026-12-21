// REQ-790 (Amr): "remove currency option from value wizard, it is now at the run level".
// Must-keep: the value wizard and the Edit value form show the run currency as a label with no picker.
// Must-fail: a combobox named Currency in either surface fails the assertions below.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const savedIn = (currency) => ({ version: 2, saved_at: '2026-11-20T10:00:00Z', saved_by: 'user@example.com', answers: { currency, attribution_pct: 100, drivers: {} },
  yearly: { verb: 'INCREASE REVENUE', period: 'Per Year', estimated: true, entries: [{ kind: 'money', unit: currency, amount: 1000 }], total: { unit: currency, amount: 1000 }, parts: [] } });

test('REQ-790: the value wizard and the Edit value form show the currency as a label, with no currency picker', async () => {
  const { ui, card, page } = await openCard(mountWizard({ saved: savedIn('EUR') }));
  try {
    const dialog = await openWizard(page, card);
    await dialog.locator('[data-run-currency]').waitFor({ timeout: 15000 });
    assert.match(await dialog.locator('[data-run-currency]').innerText(), /EUR/);
    assert.equal(await dialog.getByRole('combobox', { name: /Currency/ }).count(), 0, 'no currency picker in the value wizard');
    assert.equal(await dialog.locator('select[name*="urrency" i], [data-currency-select]').count(), 0, 'no currency select of any kind in the value wizard');
    await dialog.getByRole('button', { name: /Close|Cancel/ }).first().click();
    await card.getByRole('button', { name: 'Edit value' }).click();
    const panel = page.getByRole('dialog', { name: 'Edit value' });
    await panel.getByRole('button', { name: 'Let me add manually' }).click();
    assert.match(await panel.locator('[data-run-currency]').innerText(), /EUR/);
    assert.equal(await panel.getByRole('combobox').count(), 0, 'no currency picker in the Edit value form');
  } finally { await ui.close(); }
});
