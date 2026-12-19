// REQ-547: a samples.* table picked in the wizard Data step is measured directly with the sign-in identity: no "Samples cannot measure value" panel and no samples copy button.
// Usage: [--tables samples.bakehouse.sales_transactions]. The walk never starts a run (no job is created); it checks the Data step and that Next is enabled with the samples pick.
import { checks, main } from './rowwalk.mjs';
import { expansions, tickTables } from './walkpick.mjs';

const settle = (page, ms) => page.waitForTimeout(ms);
export const spec = {
  id: 'REQ-547', title: 'Samples pick shows no cannot-measure panel or copy button and the wizard can continue', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    const tables = String(a.tables || 'samples.bakehouse.sales_transactions').split(',').filter(Boolean);
    await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 30000 }); await settle(page, 3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click({ timeout: 30000 }); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
    const next = page.getByRole('button', { name: 'Next', exact: true });
    await next.click(); await settle(page, 2500);
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next.click(); await settle(page, 2500); }
    await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    const { cats, schemas } = expansions(tables);
    for (const c of cats) { await page.getByRole('button', { name: `Expand ${c}`, exact: true }).waitFor({ timeout: 120000 }); await page.getByRole('button', { name: `Expand ${c}`, exact: true }).click(); await settle(page, 3000); }
    for (const sc of schemas) { const s = sc.split('.')[1]; await page.getByRole('button', { name: new RegExp(`Expand .*${s}$`) }).first().click(); await settle(page, 3000); }
    await tickTables(page, tables, '');
    await settle(page, 3000);
    a._tables = tables;
  },
  async expect(page) {
    const c = checks();
    c.ok((await page.getByText('Samples cannot measure value').count()) === 0, '"Samples cannot measure value" panel is shown');
    c.ok((await page.locator('[data-samples-copy]').count()) === 0, 'samples copy button [data-samples-copy] is shown');
    const next = page.getByRole('button', { name: 'Next', exact: true });
    c.ok(await next.isEnabled().catch(() => false), 'Next is disabled with the samples table picked');
    return c.failures;
  },
};
main(spec, import.meta.url);
