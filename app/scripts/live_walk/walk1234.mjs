// REQ-1234 (REQ-585 R9): pressing Next on the table tree (Classify) step keeps the Discover wizard open and moves it to the Links step.
// Usage: --tables catalog.schema.t1,catalog.schema.t2,... (at least two the walk identity and the App can read). Never launches a run: the walk stops on the Links step (the runSpec screenshot shows it).
import { checks, main } from './rowwalk.mjs';
import { schemaExpandName, tickTables, waitNextEnabled } from './walkpick.mjs';
import { includeExcluded } from './nextGate.mjs';
import { settle } from './walklib.mjs';

const step = (page) => page.locator('[data-wiz-step]').first().getAttribute('data-wiz-step').catch(() => null);
export const spec = {
  id: 'REQ-1234', title: 'Next on the table tree step keeps the Discover wizard open', needs: ['tables'],
  route: () => '/#/home',
  async steps(page, a) {
    const tables = String(a.tables).split(',').filter(Boolean);
    const [cat, sch] = tables[0].split('.');
    const next = async (label) => { const b = page.getByRole('button', { name: 'Next', exact: true }); await waitNextEnabled(page, b, label); await b.click(); await settle(page, 2500); };
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
    await next('start');
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next('path'); }
    await page.locator('[data-wiz-step=data]').waitFor({ state: 'visible', timeout: 30000 });
    await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await page.getByRole('button', { name: `Expand ${cat}`, exact: true }).click(); await settle(page, 3000);
    await page.getByRole('button', { name: schemaExpandName(cat, sch), exact: true }).click(); await settle(page, 3000);
    await tickTables(page, tables, ''); await settle(page, 3000);
    await next('data');
    await page.locator('[data-wiz-step=tree]').waitFor({ state: 'visible', timeout: 60000 }); await page.waitForTimeout(4000);
    await includeExcluded(page, tables); await settle(page, 1500);
    this.before = await step(page);
    await page.screenshot({ path: `${a.out}/shots/REQ-1234_${a.viewport || page.viewportSize().width}_tree_before_next.png` }).catch(() => {});
    await next('tree'); // the press under test
  },
  async expect(page) {
    const c = checks();
    c.ok(this.before === 'tree', `the walk was not on the table tree step before Next (step=${this.before})`);
    c.ok(await page.locator('[data-wiz-step=links]').first().waitFor({ state: 'visible', timeout: 20000 }).then(() => true, () => false), `the wizard did not move to the Links step; step now = ${await step(page)}`);
    c.ok(!/#\/home\b/.test(page.url()), `the wizard closed: url is ${page.url().replace(/^https?:\/\/[^/]+/, '')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
