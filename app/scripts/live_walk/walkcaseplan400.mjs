// C70-CASEPLAN-400: in the Value dialog a model/row filter set to the text "null" is treated as is-not-null or no filter; Calculate now must not answer 400.
// Usage: --session <run id> --uc <use case title>. Run steps: open Calculate value, tick the filter scope, put "null" in the filter value, Calculate now.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const spec = {
  id: 'C70-CASEPLAN-400', title: 'Value dialog: filter text "null" does not 400', needs: ['session', 'uc'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const d = page.locator('[role=dialog]');
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    await page.getByText(a.uc, { exact: true }).first().click();
    await page.locator('[data-use-case-row]').getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    await d.waitFor({ timeout: 20000 });
    a.responses = []; page.on('response', (r) => { if (/value|plan/i.test(new URL(r.url()).pathname)) a.responses.push(`${r.status()} ${new URL(r.url()).pathname}`); });
    const filter = d.getByRole('radio', { name: /filter/i }).first();
    if (await filter.count()) await filter.check();
    const val = d.getByRole('textbox').last(); await val.fill('null');
    await d.getByRole('button', { name: /^Calculate now$/ }).click(); await page.waitForTimeout(8000);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(await page.locator('[role=dialog]').count() > 0, 'Value dialog is gone: the walk never reached it');
    c.ok(!(a.responses || []).some((r) => r.startsWith('400')), `plan/value route answered 400: ${(a.responses || []).join(', ')}`);
    c.ok(await page.locator('[role=dialog] [role=alert]').count() === 0, 'dialog shows an error alert');
    c.ok((a.responses || []).length > 0, 'no plan/value request was made: the filter was not applied');
    return c.failures;
  },
};
main(spec, import.meta.url);
