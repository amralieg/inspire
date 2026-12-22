import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { openCard, openWizard } from './valueWizardSupport.mjs';
import { goTo507, mountReq507 } from './req507Support.mjs';

test.after(closeBrowser);

test('REQ-550: the value dialog ramp and cost step fills its body, with no empty band under the last control', async () => {
  const { ui, card, page } = await openCard(mountReq507({}));
  try {
    const dialog = await openWizard(page, card);
    await goTo507(dialog, 'economics:ramp');
    const m = await page.evaluate(() => {
      const body = document.querySelector('[data-wizard-body]');
      const cost = document.querySelector('[data-wizard-page="economics:cost"]');
      const plot = document.querySelector('[data-projection-plot]').getBoundingClientRect();
      const b = body.getBoundingClientRect();
      const padBottom = parseFloat(getComputedStyle(body).paddingBottom) || 0;
      return { gap: b.bottom - padBottom - cost.getBoundingClientRect().bottom, plotH: plot.height };
    });
    assert.ok(m.gap < 24, `empty band of ${m.gap}px under the last control`);
    assert.ok(m.plotH > 32, `the chart grew into the free space (${m.plotH}px)`);
  } finally { await ui.close(); }
});
