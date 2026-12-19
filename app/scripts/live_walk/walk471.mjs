// REQ-471: on an installed scratch App the defaults endpoint skips the Setup Wizard and the Data step lists the catalogs (no wizard, no 4xx/5xx, no console errors) at both screens.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-471', title: 'Defaults skip the Setup Wizard; Data step catalog list loads', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    const s = a.state || (a.state = {});
    s.defaults = await page.evaluate(async () => { const r = await fetch('/api/defaults'); const j = await r.json().catch(() => ({})); return { status: r.status, skip: j.envSkipsSetupWizard, warehouse: !!j.warehouseId, db: !!j.inspireDatabase }; });
    const gs = page.getByRole('button', { name: 'Get Started' }).first();
    if (await gs.isVisible({ timeout: 20000 }).catch(() => false)) { await gs.click(); await page.waitForTimeout(3000); }
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click({ timeout: 30000 });
    await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
    for (let i = 0; i < 3 && !(await page.locator('[data-wiz-step=data]').count()); i++) {
      if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click().catch(() => {});
      await page.getByRole('button', { name: 'Next', exact: true }).click({ timeout: 15000 }).catch(() => {}); await page.waitForTimeout(2000);
    }
    await page.locator('[data-wiz-kind=choose]').click({ timeout: 30000 });
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await page.waitForTimeout(2000);
  },
  async expect(page, a) {
    const c = checks(); const d = (a.state || {}).defaults || {};
    c.ok(d.status === 200 && d.skip === true && d.warehouse && d.db, `defaults did not skip the wizard: ${JSON.stringify(d)}`);
    c.ok(!(await page.getByText(/Setup Wizard/i).count()), 'the Setup Wizard is shown');
    const n = await page.getByRole('button', { name: /^Expand / }).count();
    c.ok(n > 0, 'the catalog list is empty (no Expand rows)');
    console.log(`catalogs listed: ${n}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
