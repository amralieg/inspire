import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { openCard, openWizard } from './valueWizardSupport.mjs';
import { mountReq507 } from './req507Support.mjs';

test.after(closeBrowser);

const calcNow = (dialog) => dialog.getByRole('button', { name: 'Calculate now', exact: true });
const markerOf = (dialog) => dialog.locator('[data-wizard-page]').first().getAttribute('data-wizard-page', { timeout: 15000 });

test('REQ-442: Calculate now is on every wizard step up to Save, with no step skipped', async () => {
  const { ui, card, page } = await openCard(mountReq507({ puts: [] }));
  try {
    const dialog = await openWizard(page, card);
    const seen = [];
    const missing = [];
    for (let i = 0; i < 40; i += 1) {
      const now = await markerOf(dialog);
      if (now === 'terms' || now === 'save') break;
      seen.push(now);
      if ((await calcNow(dialog).count()) !== 1) missing.push(now);
      await dialog.getByRole('button', { name: 'Next', exact: true }).click();
      await page.waitForFunction((prev) => document.querySelector('[role=dialog] [data-wizard-page]')?.getAttribute('data-wizard-page') !== prev, now, { timeout: 15000 });
    }
    assert.ok(seen.length >= 5, `walked every step before Save, saw ${seen.join(', ')}`);
    assert.deepEqual(missing, [], `steps without Calculate now: ${missing.join(', ')}`);
    assert.ok(['terms', 'save'].includes(await markerOf(dialog)), 'the walk ended on the Save step');
    assert.equal(await calcNow(dialog).count(), 0, 'the Save step has no Calculate now');
  } finally { await ui.close(); }
});
