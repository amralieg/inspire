// REQ-492: the value dialog draws each formula as a diagram: one box per input, signs between them, a result box equal to the shown amount.
// Usage: --session <run id> --uc <use case title>. Read-only: opens the dialog, never saves.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT, rowOfUc } from './walkpick.mjs';
export const spec = {
  id: 'REQ-492', title: 'Value dialog formula diagram: input boxes, signs, result box equals shown amount', needs: ['session', 'uc'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    await rowOfUc(page, a.uc).getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click({ timeout: 20000 });
    const d = page.locator('[role=dialog]');
    await d.waitFor({ timeout: 20000 });
    // REQ-771: Edit value opens the panel (Keep / Let me add manually / Recalculate) first; the formula diagram is in the wizard Recalculate opens.
    const rc = d.getByRole('button', { name: /^Recalculate$/ });
    if (await rc.count()) { await rc.click({ timeout: 10000 }); await page.waitForTimeout(3000); }
    for (let i = 0; i < 8; i++) {
      if (await d.locator('[data-formula-diagram]').count()) break;
      await d.getByRole('button', { name: /^Next/ }).first().click({ timeout: 5000 }).catch(() => {});
      await page.waitForTimeout(2500);
    }
    await d.locator('[data-formula-diagram]').first().waitFor({ timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(4000);
  },
  async expect(page) {
    const c = checks(); const d = page.locator('[role=dialog]');
    if (!(await c.visible(d, 'Value dialog not open'))) return c.failures;
    const g = d.locator('[data-formula-diagram]').first();
    if (!(await c.visible(g, 'no [data-formula-diagram] in the value dialog'))) return c.failures;
    const n = await g.locator('[data-diagram-input]').count();
    const ops = await g.locator('[data-diagram-op]').count();
    c.ok(n >= 2, `input boxes ${n} < 2`);
    c.ok(ops === n, `signs ${ops} != input boxes ${n} (n-1 signs and one equals sign)`);
    const result = (await g.locator('[data-diagram-result]').first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
    c.ok(!!result, 'no result box');
    const line = (await d.locator('[data-formula-line]').first().innerText().catch(() => '')).replace(/\s+/g, ' ');
    c.ok(!!result && line.includes(result), `result box "${result}" is not in the shown amount line "${line.slice(0, 120)}"`);
    console.log(`REQ492 inputs=${n} ops=${ops} result=${result}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
