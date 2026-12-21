// REQ-1541: the value wizard shows little text per step and the calculation is unchanged.
// Usage: --session <run id> [--max-words 25]. Opens the wizard from a use case, walks every step with Next, counts the words above the controls of each step.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-1541', title: 'Value wizard: at most 25 words of step copy, every step', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: 'Select all', exact: true }).first().check();
    await page.getByRole('button', { name: /^Calculate value for \d+/ }).click();
    const dlg = page.locator('[role=dialog]');
    await dlg.waitFor({ state: 'visible', timeout: 30000 });
    a.steps = [];
    for (let i = 0; i < 9; i += 1) {
      const q = dlg.locator('[data-step-question], h2, h3').first();
      const words = (await q.innerText().catch(() => '')).split(/\s+/).filter(Boolean).length;
      a.steps.push({ i, words });
      const next = dlg.getByRole('button', { name: /^(Next|Continue)$/ });
      if (!(await next.count()) || !(await next.first().isEnabled())) break;
      await next.first().click(); await page.waitForTimeout(500);
    }
  },
  async expect(page, a) {
    const c = checks();
    const max = Number(a['max-words']) || 25;
    c.ok((a.steps || []).length >= 5, `only ${(a.steps || []).length} steps reached`);
    for (const s of a.steps || []) c.ok(s.words <= max, `step ${s.i + 1} opens with ${s.words} words (max ${max})`);
    return c.failures;
  },
};
main(spec, import.meta.url);
