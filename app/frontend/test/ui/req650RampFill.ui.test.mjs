import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, openCard, openWizard } from './valueWizardSupport.mjs';
import { mountReq507 } from './req507Support.mjs';

test.after(closeBrowser);

for (const width of [1440, 1280]) {
  test(`REQ-650: the ramp page content fills the dialog width at ${width}`, async () => {
    const { ui, card, page } = await openCard(mountReq507({ puts: [] }));
    try {
      await page.setViewportSize({ width, height: 900 });
      const dialog = await openWizard(page, card);
      await goTo(dialog, 'economics:ramp');
      const m = await page.evaluate(() => {
        const d = document.querySelector('[role=dialog]').getBoundingClientRect();
        const p = document.querySelector('[data-wizard-page="economics:ramp"]');
        const r = p.getBoundingClientRect();
        const right = Math.max(...[...p.querySelectorAll('*')].map((e) => e.getBoundingClientRect().right));
        return { dw: d.width, pw: r.width, used: right - r.left };
      });
      assert.ok(m.used >= m.pw * 0.8, `content uses ${Math.round(m.used)} of ${Math.round(m.pw)}px (dialog ${Math.round(m.dw)})`);
    } finally { await ui.close(); }
  });
}
