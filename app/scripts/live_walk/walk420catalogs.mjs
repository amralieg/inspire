// REQ-420: after the user changed the catalog list at install, the wizard Data step offers exactly the current catalogs and never a dropped one.
// Usage: --has <catalog that is still offered> --lacks <dropped catalog that must not be offered>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-420', title: 'Data step offers the current catalogs, not a dropped one', needs: ['has', 'lacks'],
  route: () => '/#/home',
  async steps(page) {
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await page.waitForTimeout(3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await page.waitForTimeout(2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
    const next = page.getByRole('button', { name: 'Next', exact: true });
    await next.click(); await page.waitForTimeout(2500);
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next.click(); await page.waitForTimeout(2500); }
    await page.locator('[data-wiz-kind=choose]').click(); await page.waitForTimeout(3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 240000 }).catch(() => {});
    await page.waitForTimeout(3000);
  },
  async expect(page, a) {
    const c = checks();
    const names = await page.getByRole('button', { name: /^Expand / }).evaluateAll((l) => l.map((e) => e.getAttribute('aria-label') || e.innerText));
    console.log('CATALOGS OFFERED', JSON.stringify(names));
    c.ok(names.some((n) => n.includes(a.has)), `catalog ${a.has} is not offered (offered: ${names.join(', ').slice(0, 300)})`);
    c.ok(!names.some((n) => n.endsWith(a.lacks) || n.includes(`Expand ${a.lacks}`)), `dropped catalog ${a.lacks} is still offered`);
    return c.failures;
  },
};
main(spec, import.meta.url);
