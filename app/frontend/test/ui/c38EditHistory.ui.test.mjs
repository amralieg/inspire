// RC7W-W10-07: the Edit value panel has a History button that opens the saved versions of the value.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { mountWizard, openCard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

const yearly = (amount) => ({ verb: 'INCREASE REVENUE', period: 'Per Year', calculated: true, currency: 'USD', total: { unit: 'USD', amount } });
const history = [
  { version: 2, saved_at: '2026-11-20T10:00:00Z', saved_by: 'amr@example.com', yearly: yearly(250000) },
  { version: 1, saved_at: '2026-11-19T10:00:00Z', saved_by: 'amr@example.com', yearly: yearly(100000) },
];

test('Edit value: History lists both saved versions', async () => {
  const { ui, card, page } = await openCard(mountWizard({ history }));
  try {
    await card.getByRole('button', { name: 'Edit value' }).click();
    const panel = page.getByRole('dialog', { name: 'Edit value' });
    await panel.getByRole('button', { name: 'History' }).click();
    const rows = panel.locator('[data-history-row]');
    await rows.first().waitFor();
    assert.equal(await rows.count(), 2);
    const text = await panel.innerText();
    assert.match(text, /250K|250,000/);
    assert.match(text, /100K|100,000/);
  } finally { await ui.close(); }
});
