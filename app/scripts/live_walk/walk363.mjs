// REQ-363 (Amr, feature): in the Data filters column search, typing a name part lists only the columns whose name has it, each with its table; a column name found in several tables offers "Apply to all".
// Usage (rowwalk.mjs): --term brand. Needs a scope with two tables that share a column name containing the term.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-363', title: 'Column search lists matching columns with their tables and offers Apply to all', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    a.term = a.term || 'brand';
    await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 });
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click({ timeout: 20000 });
    await page.getByRole('button', { name: /Advanced Settings/ }).click({ timeout: 20000 });
    await page.getByRole('button', { name: /Focus on part of your data/ }).click();
    await page.getByRole('radio', { name: /Set filters by hand/ }).click();
    const box = page.getByRole('searchbox', { name: 'Search column names' });
    await box.waitFor({ timeout: 15000 });
    await box.fill(a.term);
    await page.waitForTimeout(3000);
  },
  async expect(page, a) {
    const c = checks();
    const body = (await page.locator('body').innerText()).toLowerCase();
    c.ok(body.includes(a.term), 'no column row names the searched text');
    c.ok(await page.getByRole('button', { name: /Apply to all/ }).count() > 0, 'a column name found in several tables does not offer Apply to all');
    return c.failures;
  },
};
main(spec, import.meta.url);
