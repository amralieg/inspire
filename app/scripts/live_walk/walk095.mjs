// REQ-095: on Start, the Value across runs banner sits above the all-runs stats, and the stats collapse and expand (click, Enter, Space) and the choice is remembered.
import { checks, main } from './rowwalk.mjs';
const TOGGLE = /Totals in this .* Database/;
export const spec = {
  id: 'REQ-095', title: 'Start: Value across runs above all-runs stats; stats collapse and expand', needs: [],
  route: () => '/#/start',
  async steps(page) {
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click({ timeout: 15000 }).catch(() => {});
    await page.getByRole('button', { name: 'Value across all runs', exact: true }).click({ timeout: 30000 });
    await page.getByRole('region', { name: 'Across all runs' }).waitFor({ timeout: 30000 });
  },
  async expect(page) {
    const c = checks();
    const overall = page.getByRole('region', { name: 'Value across runs' });
    const stats = page.getByRole('region', { name: 'Across all runs' });
    if (!(await c.visible(overall, 'Value across runs region missing')) || !(await c.visible(stats, 'Across all runs region missing'))) return c.failures;
    c.ok((await overall.boundingBox()).y < (await stats.boundingBox()).y, 'value banner is not above the all-runs stats');
    const toggle = stats.getByRole('button', { name: TOGGLE });
    if (!(await c.visible(toggle, 'stats toggle missing'))) return c.failures;
    const exp = () => toggle.getAttribute('aria-expanded');
    if (await exp() === 'false') await toggle.click();
    c.ok(await exp() === 'true', 'stats do not start expanded');
    await toggle.focus(); await page.keyboard.press('Enter');
    c.ok(await exp() === 'false', 'Enter does not collapse');
    await page.keyboard.press('Space');
    c.ok(await exp() === 'true', 'Space does not expand');
    await toggle.click();
    c.ok(await exp() === 'false', 'click does not collapse');
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click({ timeout: 8000 }).catch(() => {});
    await page.getByRole('button', { name: 'Value across all runs', exact: true }).click({ timeout: 30000 }).catch(() => {});
    const t2 = page.getByRole('button', { name: TOGGLE });
    c.ok(await t2.first().waitFor({ timeout: 30000 }).then(() => true).catch(() => false), 'toggle missing after reload');
    c.ok((await t2.first().getAttribute('aria-expanded')) === 'false', 'collapsed choice not remembered after reload');
    return c.failures;
  },
};
main(spec, import.meta.url);
