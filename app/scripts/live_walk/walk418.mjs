// REQ-418: the build wizard offers the per-user identity choice ("Who sees which rows") only for a source with a row filter or column mask (or under Advanced once built); a plain source hides it and the App runs as its service principal.
// Usage: --session <finished discovery run id>. Opens the first "Build MVP" wizard on a use case, steps to the last step without starting a build, and reads every step.
import { checks, main } from './rowwalk.mjs';
const IDENTITY = /Who sees which rows|per-user|per user|on behalf of the person/i;
export const spec = {
  id: 'REQ-418', title: 'Build wizard hides the per-user identity step for a source with no row filters or column masks', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    await page.getByRole('button', { name: /^Build MVP/i }).first().click({ timeout: 60000 });
    await page.locator('[role=dialog]').waitFor({ state: 'visible', timeout: 30000 });
    const dlg = page.locator('[role=dialog]');
    spec.seen = [];
    for (let k = 0; k < 14; k++) {
      spec.seen.push({ ids: await dlg.locator('[data-step-go]').evaluateAll((l) => l.map((e) => e.getAttribute('data-step-go'))).catch(() => []), text: await dlg.innerText().catch(() => '') });
      if (await dlg.getByRole('button', { name: /All Good, Build it Now/ }).count()) break;
      const n = dlg.getByRole('button', { name: /^Next/ });
      for (let w = 0; w < 40 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      if (!(await n.count())) break;
      await n.first().click(); await page.waitForTimeout(2500);
    }
  },
  async expect() {
    const c = checks();
    c.ok(spec.seen?.length >= 2, `wizard stepped through only ${spec.seen?.length || 0} steps`);
    const labels = spec.seen.flatMap((s) => s.ids);
    c.ok(!labels.some((i) => /access|identity/i.test(i)), `a step id names the identity choice: ${labels.filter((i) => /access|identity/i.test(i)).join(',')}`);
    spec.seen.forEach((s, i) => { const m = IDENTITY.exec(s.text); c.ok(!m, `step ${i + 1} (${s.ids.join('>')}) shows identity text for a source with no row filter or column mask: "${m ? s.text.slice(Math.max(0, m.index - 80), m.index + 120).replace(/\s+/g, ' ') : ''}"`); });
    return c.failures;
  },
};
main(spec, import.meta.url);
