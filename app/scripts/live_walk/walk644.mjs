// REQ-644: the catalog list is read once per wizard, however often the person goes Next and Back from the Data step.
// Usage: no extra args. Opens Get Started, then Start New Discovery, reaches the Data step (Let Inspire find data), presses Next then Back twice, counts GET /api/catalogs.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-644', title: 'Data step: catalog list read once across Next/Back twice', needs: [],
  route: () => '/',
  async steps(page, a) {
    const reads = [];
    page.on('request', (r) => { const u = new URL(r.url()); if (r.method() === 'GET' && u.pathname === '/api/catalogs') reads.push(u.pathname); });
    a._reads = reads;
    await page.getByRole('button', { name: 'Get Started' }).first().click();
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click();
    const next = page.getByRole('button', { name: 'Next', exact: true });
    const name = page.getByLabel('Business Name', { exact: true });
    const data = page.locator('[data-wiz-step=data]');
    for (let i = 0; i < 4 && !(await data.isVisible().catch(() => false)); i += 1) {
      await page.waitForTimeout(1500);
      if (await name.count()) await name.fill('Live walk');
      const path = page.locator('[data-wiz-path=discover]');
      if (await path.count() && await path.first().isVisible()) await path.first().click();
      if (await data.isVisible().catch(() => false)) break;
      await next.click();
    }
    await data.waitFor({ state: 'visible', timeout: 20000 });
    await page.locator('[data-wiz-kind=find]').click();
    await page.waitForTimeout(3000);
    for (let i = 0; i < 2; i += 1) {
      await next.waitFor({ state: 'visible' });
      for (let t = 0; t < 40 && await next.isDisabled(); t += 1) await page.waitForTimeout(1000);
      await next.click();
      await page.locator('[data-wiz-step=tree]').waitFor({ state: 'visible', timeout: 30000 });
      await page.getByRole('button', { name: 'Back', exact: true }).click();
      await data.waitFor({ state: 'visible', timeout: 30000 });
    }
    await page.waitForTimeout(1500);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a._reads.length === 1, `GET /api/catalogs read ${a._reads.length} times, expected 1`);
    return c.failures;
  },
};
main(spec, import.meta.url);
