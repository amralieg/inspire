// REQ-594a: the value wizard shows the live formula bar ([data-value-formula-bar]) on every step of Recalculate.
// REQ-594b: the volume input (per year) is read from the data: the bar's Records counted box and the formula line name the data, not a flat default.
// Usage: --session <run id>. Opens Edit value (or Calculate value) on the first row, Recalculate, steps through every step, never saves.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const dlg = (page) => page.locator('[role=dialog]');
export const spec = {
  id: 'REQ-594ab', title: 'Value wizard: formula bar on every step; volume per year read from the data', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    const n = (globalThis.__w594 = { steps: [], changed: null, panel: '' });
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 90000 });
    await page.locator('[data-use-case-row]').getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click({ timeout: 20000 });
    const d = dlg(page); await d.first().waitFor({ timeout: 20000 });
    n.panel = (await d.first().innerText()).replace(/\s+/g, ' ').slice(0, 600);
    const rc = d.getByRole('button', { name: /^Recalculate$/ });
    if (await rc.count()) { await rc.click({ timeout: 10000 }); await page.waitForTimeout(3000); }
    for (let k = 0; k < 16; k++) {
      const bar = d.locator('[data-value-formula-bar]');
      const title = (await d.locator('h2, h3').first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 60);
      const boxes = await bar.locator('[data-formula-box]').evaluateAll((l) => l.map((e) => `${e.dataset.formulaBox}=${e.querySelector('b')?.innerText}`)).catch(() => []);
      n.steps.push({ k, title, bar: await bar.count() > 0 && await bar.first().isVisible().catch(() => false), boxes });
      if (n.changed === null) { // update check: change one numeric input on the first step that has one, the bar must change
        const inp = d.locator('input[type=number], input[inputmode=decimal], input[inputmode=numeric]').first();
        if (await inp.count() && await inp.isVisible().catch(() => false)) {
          const before = await bar.first().innerText().catch(() => ''); const v = Number(await inp.inputValue().catch(() => '')) || 10;
          await inp.fill(String(v * 2)); await inp.blur().catch(() => {});
          for (let w = 0; w < 20; w++) { await page.waitForTimeout(1000); if ((await bar.first().innerText().catch(() => before)) !== before) break; }
          n.changed = (await bar.first().innerText().catch(() => before)) !== before; n.changedAt = title;
        }
      }
      const next = d.getByRole('button', { name: /^Next/ });
      if (!(await next.count())) break;
      for (let w = 0; w < 60 && (await next.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      await next.first().click(); await page.waitForTimeout(2500);
    }
  },
  async expect(page) {
    const c = checks(); const n = globalThis.__w594 || { steps: [] };
    c.ok(n.steps.length >= 4, `only ${n.steps.length} wizard steps reached`);
    for (const s of n.steps) c.ok(s.bar, `no visible formula bar on step ${s.k} "${s.title}"`);
    const vol = n.steps.map((s) => s.boxes.find((b) => b.startsWith('volume='))).filter(Boolean).pop() || '';
    c.ok(/volume=\d/.test(vol) && !/Not set/.test(vol), `Records counted box shows no number from the data: "${vol}"`);
    if (n.changed === false) c.ok(false, `formula bar did not change after editing an input on "${n.changedAt}"`);
    console.log(`W594 steps=${n.steps.length} bars=${n.steps.filter((s) => s.bar).length} volume=${vol} inputChanged=${n.changed} at=${n.changedAt || '-'} titles=${n.steps.map((s) => s.title).join(' > ')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
