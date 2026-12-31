// REQ-128: a metric view never appears in the Launch table picker (Data step, Let me choose); the plain tables beside it still do.
// Usage: --cat C --sch S --tables c.s.t1,c.s.t2 --metric c.s.metric_view_name
import { checks, main } from './rowwalk.mjs';
import { gridRows } from './tablesGuard.mjs';
export const spec = {
  id: 'REQ-128', title: 'Launch table picker lists tables and hides metric views', needs: ['cat', 'sch', 'tables', 'metric'],
  route: () => '/#/home',
  async steps(page, a) {
    await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 });
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click({ timeout: 20000 });
    await page.locator('[data-wiz-step=start]').waitFor({ timeout: 20000 });
    await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
    const next = async () => { await page.getByRole('button', { name: 'Next', exact: true }).click(); await page.waitForTimeout(2500); };
    await next();
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(); }
    await page.locator('[data-wiz-step=data]').waitFor({ timeout: 20000 });
    await page.locator('[data-wiz-kind=choose]').click(); await page.waitForTimeout(3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await page.getByRole('button', { name: `Expand ${a.cat}`, exact: true }).waitFor({ timeout: 120000 });
    await page.getByRole('button', { name: `Expand ${a.cat}`, exact: true }).click(); await page.waitForTimeout(3000);
    await page.getByRole('button', { name: `Expand ${a.cat}.${a.sch}`, exact: true }).click();
    await page.locator('[data-grid-row]').filter({ hasText: a.tables.split(',')[0].split('.').pop() }).first().waitFor({ timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(3000);
  },
  async expect(page, a) {
    const c = checks();
    const rows = (await gridRows(page)).map((r) => r.name);
    for (const t of a.tables.split(',')) c.ok(rows.includes(t), `plain table ${t} not listed; rows under the schema: ${rows.filter((r) => r.startsWith(`${a.cat}.${a.sch}.`)).join(', ') || 'none'}`);
    const short = a.metric.split('.').pop();
    c.ok(!rows.includes(a.metric), `metric view ${a.metric} is listed in the picker`);
    c.ok(await page.getByRole('checkbox', { name: a.metric, exact: true }).count() === 0, `metric view ${a.metric} has a checkbox`);
    c.ok(!(await page.locator('body').innerText()).includes(short), `metric view name ${short} appears on the page`);
    return c.failures;
  },
};
main(spec, import.meta.url);
