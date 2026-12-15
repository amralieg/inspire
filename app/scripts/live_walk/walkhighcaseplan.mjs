// C70-CASEPLAN-400: Review > first use case row > Edit value > Recalculate opens the Calculate value dialog; the case plan the dialog asks for (POST .../value/case-plan) answers 2xx, then Calculate now answers 2xx and no error shows.
// Usage: --session <run id with calculated values>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'C70-CASEPLAN-400', title: 'Review: Calculate value at stake asks the case plan with no 400', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    a.responses = [];
    page.on('response', (r) => { const u = new URL(r.url()); if (/value|plan/i.test(u.pathname) && r.request().method() !== 'GET') a.responses.push(`${r.status()} ${r.request().method()} ${u.pathname}`); });
    await page.getByRole('checkbox', { name: /^Select / }).first().waitFor({ timeout: 60000 });
    const calc = page.locator('[data-value-calculate]:visible').first();
    if (await calc.count()) { a.path = 'Calculate value'; await calc.click(); } else {
      a.path = 'Edit value > Recalculate';
      const edit = page.locator('[data-value-edit]:visible').first();
      await edit.waitFor({ timeout: 20000 });
      await edit.click();
      await page.getByRole('button', { name: /^Recalculate$/ }).click({ timeout: 20000 });
    }
    const d = page.locator('[role=dialog]').last();
    await d.waitFor({ timeout: 20000 });
    await page.waitForTimeout(25000);
    a.planSeen = a.responses.filter((r) => /case-plan/.test(r)).length;
    a.dialogText = (await d.innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 300);
    const filter = d.getByRole('radio', { name: /filter/i }).first();
    if (await filter.count()) { await filter.check().catch(() => {}); a.filterSet = true; const val = d.getByRole('textbox').last(); await val.fill('null').catch(() => {}); await page.waitForTimeout(8000); }
    const now = d.getByRole('button', { name: /^Calculate now$/ });
    if (await now.count() && await now.isEnabled()) { await now.click(); await page.waitForTimeout(30000); }
    a.dialogText = (await d.innerText().catch(() => a.dialogText)).replace(/\s+/g, ' ').slice(0, 300);
  },
  async expect(page, a) {
    const c = checks();
    c.ok((a.responses || []).some((r) => /case-plan/.test(r)), `the dialog never asked the case plan: ${(a.responses || []).join(', ')}`);
    c.ok(!(a.responses || []).some((r) => /^4\d\d /.test(r)), `a value/plan route answered 4xx: ${(a.responses || []).join(', ')}`);
    c.ok((a.responses || []).some((r) => /^2\d\d .*case-plan/.test(r)), `no case-plan answer was 2xx: ${(a.responses || []).join(', ')}; dialog: ${a.dialogText}`);
    c.ok(await page.locator('[role=dialog] [role=alert]').count() === 0, `dialog shows an error alert; dialog: ${a.dialogText}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
