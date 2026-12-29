import test from 'node:test';
import assert from 'node:assert/strict';
import { closeBrowser } from './uiSupport.mjs';
import { goTo, openCard, openWizard } from './valueWizardSupport.mjs';
import { mountReq507 } from './req507Support.mjs';

test.after(closeBrowser);

for (const width of [1440, 1280]) {
  test(`REQ-650: the Y1-Y3 grid spans the ramp page and its last input ends at the page right edge at ${width}`, async () => {
    const { ui, card, page } = await openCard(mountReq507({ puts: [] }));
    try {
      await page.setViewportSize({ width, height: 900 });
      const dialog = await openWizard(page, card);
      await goTo(dialog, 'economics:ramp');
      const m = await page.evaluate(() => {
        const p = document.querySelector('[data-wizard-page="economics:ramp"]').getBoundingClientRect();
        const g = document.querySelector('[data-ramp-years]').getBoundingClientRect();
        const ins = [...document.querySelectorAll('[data-ramp-years] input')].map((e) => e.getBoundingClientRect());
        return { pw: p.width, pr: p.right, gw: g.width, lastRight: Math.max(...ins.map((i) => i.right)) };
      });
      assert.ok(m.gw >= m.pw * 0.9, `Y1-Y3 grid ${Math.round(m.gw)}px of page ${Math.round(m.pw)}px`);
      assert.ok(m.pr - m.lastRight <= m.pw * 0.1, `void right of the last year input ${Math.round(m.pr - m.lastRight)}px`);
    } finally { await ui.close(); }
  });
}
