// REQ-594f: the Value dialog economics page shows Y1-Y3 with CAPEX and OPEX per year.
// Read only: opens the dialog on the first use case, walks Next to the ramp page, never presses Accept and save.
// Usage: --session <session id> [--uc <use case title>].
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const STEPS = ['Data', 'Kinds', 'Each kind', 'Value story', 'Terms and accept'];
export const spec = {
  id: 'REQ-594f', title: 'Value dialog projection: Y1-Y3 with CAPEX and OPEX', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    if (a.uc) await page.getByText(a.uc, { exact: true }).first().click();
    await page.locator('[data-use-case-row]').getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
    // the Discover run already values every row, so Edit value opens the summary; Recalculate there opens the wizard (never Accept and save)
    const rc = d.getByRole('button', { name: /^Recalculate$/ });
    if (await rc.count()) { await rc.click(); await page.waitForTimeout(3000); }
    for (let i = 0; i < 14 && !(await d.locator('[data-wizard-page="economics:ramp"]').count()); i++) {
      await d.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
      const next = d.getByRole('button', { name: /^Next$/ });
      if (!(await next.count())) break;
      for (let t = 0; t < 120 && await next.isDisabled(); t++) await page.waitForTimeout(1000);
      if (await next.isDisabled()) break;
      const before = await d.innerText();
      await next.click();
      for (let t = 0; t < 120 && (await d.innerText()) === before; t++) await page.waitForTimeout(1000);
      await page.waitForTimeout(1500);
    }
  },
  async expect(page) {
    const c = checks(); const d = page.locator('[role=dialog]');
    const pg = d.locator('[data-wizard-page="economics:ramp"]').first();
    if (!(await c.visible(pg, 'Over time and cost page never reached'))) return c.failures;
    const t = await pg.innerText();
    for (const y of ['Y1', 'Y2', 'Y3']) c.ok(new RegExp(`\\b${y}\\b`).test(t), `${y} missing from the projection`);
    const cap = t.match(/CAPEX\s*\S+\s*·\s*OPEX\s*\S+/g) || [];
    c.ok(cap.length >= 3, `CAPEX/OPEX strip found ${cap.length} times, want 3 (Y1-Y3)`);
    console.log(`REQ-594f strips: ${cap.join(' | ')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
