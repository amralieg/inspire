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
        const g = p.querySelector('[data-ramp-years]').getBoundingClientRect();
        const ins = [...p.querySelectorAll('[data-ramp-years] input')].map((e) => e.getBoundingClientRect());
        return { dw: d.width, pw: r.width, used: right - r.left, gw: g.width, inputs: ins.map((i) => ({ w: i.width, top: Math.round(i.top) })) };
      });
      assert.equal(m.inputs.length, 3, 'three year inputs');
      assert.equal(new Set(m.inputs.map((i) => i.top)).size, 1, 'the three years sit on one row');
      assert.ok(m.inputs.every((i) => i.w >= m.gw * 0.25), `each year input fills its third of the ${Math.round(m.gw)}px grid: ${m.inputs.map((i) => Math.round(i.w))}`);
      assert.ok(m.used >= m.pw * 0.8, `content uses ${Math.round(m.used)} of ${Math.round(m.pw)}px (dialog ${Math.round(m.dw)})`);
    } finally { await ui.close(); }
  });
}
