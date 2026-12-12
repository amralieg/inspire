// REQ-558 (RC7-B-03 class, pin): a 422 the server gives on the Kinds plan (e.g. a table with no usable date) is final, so the dialog shows the
// reason and offers no Retry; a 500 still offers it (valueWizard.ui.test.mjs W-retry).
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, mountWizard, openCard, openWizard } from './valueWizardSupport.mjs';

test.after(closeBrowser);

test('REQ-558: a 422 on the Kinds plan shows its reason and no Retry button', async () => {
  const reason = 'This table has no date column to scale the counts to a year.';
  const { ui, card, page } = await openCard(mountWizard({ planReply: { status: 422, body: { error: reason } } }));
  try {
    const dialog = await openWizard(page, card);
    await goTo(dialog, 'kinds');
    await dialog.getByText(reason).waitFor({ timeout: 15000 });
    assert.equal(await dialog.getByRole('button', { name: 'Retry' }).count(), 0, 'a 422 is the same on every try: no Retry');
  } finally { await ui.close(); }
});
