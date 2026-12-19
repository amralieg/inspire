// rwC re-walk of REQ-773: walk594a plus the Recalculate step a valued row needs before the wizard opens. Opens the wizard and never saves.
// REQ-594a + REQ-773: the Calculate/Edit value wizard shows the formula bar (3+ boxes) on every step, above the step body, and its figures change as the steps are answered.
// Usage: --session <run id>. One screenshot per viewport: shots/REQ-594a-773_<viewport>.png (taken on the last step reached).
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const dlg = (page) => page.locator('[role=dialog]');
export const spec = {
  id: 'REQ-773', title: 'Value wizard: formula bar on every step, at the top, updating', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    const seen = (globalThis.__w594 = []);
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 });
    const open = page.locator('[data-value-calculate], [data-value-edit]');
    await open.first().click();
    await dlg(page).first().waitFor({ timeout: 20000 });
    const rc = dlg(page).getByRole('button', { name: /^Recalculate$/ });
    if (await rc.count()) { await rc.click(); await page.waitForTimeout(3000); } // a row with a value opens a summary first (rwC)
    for (let i = 0; i < 24; i++) {
      await dlg(page).locator('[data-wizard-page]').first().waitFor({ timeout: 20000 });
      const at = await dlg(page).locator('[data-wizard-page]').first().getAttribute('data-wizard-page');
      await dlg(page).locator('[data-preview-state="ready"], [data-wizard-page="data"], [data-wizard-page="kinds"]').first().waitFor({ timeout: 30000 }).catch(() => {});
      const info = await page.evaluate(() => {
        const d = document.querySelector('[role=dialog]'), bar = d.querySelector('[data-value-formula-bar]'), body = d.querySelector('[data-wizard-page]');
        const b = bar?.getBoundingClientRect(), p = body?.getBoundingClientRect(), dr = d.getBoundingClientRect();
        return { bar: !!bar, boxes: d.querySelectorAll('[data-formula-box]').length, text: bar ? [...bar.querySelectorAll('[data-formula-box]')].map((x) => x.innerText.replace(/\s+/g, ' ').trim()).join(' | ') : '',
          above: !!(b && p && b.top <= p.top), nearTop: !!(b && b.top - dr.top < 260), visible: !!(b && b.width > 0 && b.height > 0) };
      });
      seen.push({ at, ...info });
      if (at === 'terms') break;
      const n = dlg(page).getByRole('button', { name: /^Next/ });
      if (!(await n.count())) break;
      for (let w = 0; w < 20 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(1500);
      await n.first().click(); await page.waitForTimeout(1500);
    }
    console.log('STEPS ' + JSON.stringify(seen));
  },
  async expect() {
    const c = checks(); const s = globalThis.__w594 || [];
    c.ok(s.length >= 5, `only ${s.length} steps reached`);
    for (const x of s) {
      c.ok(x.bar && x.visible && x.boxes >= 3, `step ${x.at}: no formula bar with 3+ boxes (bar ${x.bar}, boxes ${x.boxes})`);
      c.ok(x.above && x.nearTop, `step ${x.at}: formula bar is not at the top above the step body`);
    }
    c.ok(new Set(s.map((x) => x.text)).size > 1, 'formula bar figures never change between steps');
    return c.failures;
  },
};
main(spec, import.meta.url);
