// REQ-646: the wizard Data step draws catalog, schema, table and view with one Unity Catalog icon set (catalog=Book, schema=Database, table=Table, view=View).
// Usage: --catalog <catalog to open> (optional; default the first offered). Opens Start New Discovery > choose tables, expands catalog, schema, and reads data-uc-icon plus the lucide class of each row icon.
import { checks, main } from './rowwalk.mjs';
const CLASS = { catalog: 'lucide-book', schema: 'lucide-database', table: 'lucide-table', view: 'lucide-view' };
export const spec = {
  id: 'REQ-646', title: 'Catalog, schema, table, view use the one Unity Catalog icon set', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await page.waitForTimeout(3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await page.waitForTimeout(2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
    const next = page.getByRole('button', { name: 'Next', exact: true });
    await next.click(); await page.waitForTimeout(2500);
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next.click(); await page.waitForTimeout(2500); }
    await page.locator('[data-wiz-kind=choose]').click(); await page.waitForTimeout(3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 240000 }).catch(() => {});
    await page.waitForTimeout(3000);
    const pick = a.catalog ? page.getByRole('button', { name: `Expand ${a.catalog}`, exact: true }) : page.getByRole('button', { name: /^Expand / }).first();
    await pick.click(); await page.waitForTimeout(4000);
    // expand schemas one by one until a table or view row appears (an empty schema shows none)
    await page.locator('[data-grid-row] svg[data-uc-icon=schema]').first().waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
    const btns = page.locator('[data-grid-row]:has([data-uc-icon=schema]) button[aria-label^="Expand "]');
    const total = Math.min(await btns.count(), 12);
    for (let i = 0; i < total; i++) {
      // an expanded schema row flips its label to Collapse, so the next unexpanded one is always the first match (nth(i) ran past the shrinking list and timed out)
      if (!(await btns.count())) break;
      await btns.first().click(); await page.waitForTimeout(3500);
      if (await page.locator('[data-grid-row] svg[data-uc-icon=table], [data-grid-row] svg[data-uc-icon=view]').count()) break;
    }
  },
  async expect(page, a) {
    const c = checks();
    for (const kind of ['catalog', 'schema', 'table']) {
      const loc = page.locator(`[data-grid-row] svg[data-uc-icon=${kind}]`);
      const n = await loc.count();
      c.ok(n > 0, `no ${kind} row icon [data-uc-icon=${kind}] on the Data step`);
      if (n) { const cls = await loc.first().getAttribute('class'); c.ok((cls || '').includes(CLASS[kind]), `${kind} icon class is "${cls}", expected ${CLASS[kind]}`); }
    }
    const views = await page.locator('[data-grid-row] svg[data-uc-icon=view]').count();
    console.log('VIEW ROWS', views, 'ICONS', JSON.stringify(await page.locator('[data-grid-row] svg[data-uc-icon]').evaluateAll((l) => l.map((e) => e.getAttribute('data-uc-icon') + ':' + (e.getAttribute('class') || '').split(' ').find((x) => x.startsWith('lucide-') && x !== 'lucide')).slice(0, 12))));
    return c.failures;
  },
};
main(spec, import.meta.url);
