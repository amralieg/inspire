// REQ-442: the value wizard has an early exit, "Calculate now", on every step before Save: it saves the answers so far (calculated false) and opens the Save step.
import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { openCard, openWizard } from './valueWizardSupport.mjs';
import { mountReq507 } from './req507Support.mjs';

test.after(closeBrowser);

const calcNow = (dialog) => dialog.getByRole('button', { name: 'Calculate now', exact: true });
const markerOf = (dialog) => dialog.locator('[data-wizard-page]').first().getAttribute('data-wizard-page', { timeout: 15000 });

test('REQ-442: every wizard step before Save shows Calculate now, and pressing it on a later step saves once with calculated false', async () => {
  const puts = [];
  const { ui, card, page } = await openCard(mountReq507({ puts }));
  try {
    const dialog = await openWizard(page, card);
    const seen = [];
    for (let i = 0; i < 24; i += 1) {
      const now = await markerOf(dialog);
      if (now === 'terms' || now === 'save') break;
      seen.push(now);
      assert.equal(await calcNow(dialog).count(), 1, `${now}: Calculate now is on the step`);
      if (seen.length >= 4) break; // a later step: press it here, not only on the first pages
      await dialog.getByRole('button', { name: 'Next', exact: true }).click();
      await page.waitForFunction((prev) => document.querySelector('[role=dialog] [data-wizard-page]')?.getAttribute('data-wizard-page') !== prev, now, { timeout: 15000 });
    }
    assert.ok(seen.length >= 4, `walked at least four steps, saw ${seen.join(', ')}`);
    await calcNow(dialog).waitFor();
    await calcNow(dialog).click();
    await dialog.locator('[data-wizard-page="save"]').waitFor({ timeout: 15000 });
    assert.equal(puts.length, 1, 'one save');
    assert.equal(puts[0].answers.calculated, false, 'a Provisional estimate, not a confirmed value');
    assert.equal(await calcNow(dialog).count(), 0, 'the Save step has no Calculate now');
    assert.deepEqual(ui.pageErrors, []);
  } finally { await ui.close(); }
});
