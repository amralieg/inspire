// REQ-636: Classify groups schemas and tables under their catalog (catalog > schema > table) in both the Included and Excluded lists.
// Usage: --catalog <catalog to tick>. Reaches Classify as walk643 does, waits for it to settle, then checks every [data-tree-group].
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-636', title: 'Classify groups schemas and tables under their catalog', needs: ['catalog'],
  route: () => '/#/home',
  async steps(page, a) {
    const dialog = () => page.getByRole('dialog').first();
    const next = () => dialog().getByRole('button', { name: 'Next', exact: true });
    const until = async (fn, what, ms = 120000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await fn().catch(() => false)) return; await page.waitForTimeout(500); } throw new Error(`timeout: ${what}`); };
    const getStarted = page.getByRole('button', { name: 'Get Started' }).first();
    if (await getStarted.isVisible().catch(() => false)) await getStarted.click({ timeout: 20000 });
    await page.locator('[data-start-new]').first().click({ timeout: 30000 });
    await dialog().waitFor({ timeout: 20000 });
    const data = () => dialog().locator('[data-wiz-step="data"]');
    for (let i = 0; i < 6 && !(await data().isVisible()); i++) {
      const name = dialog().getByPlaceholder('e.g. Contoso, Acme Corp, Retail Division');
      if (await name.count()) await name.fill('Example Co');
      const path = dialog().locator('[data-wiz-path="discover"]'); if (await path.isVisible()) await path.click();
      await next().click();
    }
    const kind = dialog().locator('[data-wiz-kind="find"]');
    if ((await kind.getAttribute('aria-pressed')) !== 'true') await kind.click();
    await dialog().getByRole('radio', { name: /Choose catalogs/ }).or(dialog().getByText('Choose catalogs', { exact: true })).first().click();
    const row = dialog().locator(`[data-wiz-scope-catalog="${a.catalog}"]`);
    await until(async () => (await row.count()) > 0, `catalog ${a.catalog} listed`);
    await dialog().getByRole('button', { name: 'Clear all' }).click();
    await row.locator('input[type=checkbox]').check();
    await until(async () => !(await next().isDisabled()), 'Data reports ready');
    await next().click();
    await dialog().locator('[data-wiz-step="tree"]').waitFor({ timeout: 60000 });
    await until(async () => (await dialog().locator('[data-tree-lists]').count()) > 0 && (await dialog().locator('[data-tree-resting]').count()) === 0 && (await dialog().locator('[role="progressbar"]:visible').count()) === 0, 'Classify settles');
    // Expand the first Included schema so a table row shows under it.
    const exp = dialog().locator('[data-tree-list="in"] [data-tree-expand]').first();
    if (await exp.count()) await exp.click();
    await page.waitForTimeout(500);
  },
  async expect(page, a) {
    const c = checks();
    const lists = await page.evaluate(() => {
      const out = {};
      for (const side of ['in', 'out']) {
        out[side] = [...document.querySelectorAll(`[data-tree-list="${side}"] [data-tree-group]`)].map((g) => ({
          group: g.getAttribute('data-tree-group'),
          head: (g.querySelector('li')?.getAttribute('data-tree-item')) || g.querySelector('li')?.innerText.trim() || '',
          items: [...g.querySelectorAll('[data-tree-item]')].map((i) => ({ fqn: i.getAttribute('data-tree-item'), level: i.getAttribute('data-level') })),
        }));
      }
      return out;
    });
    console.log('TREE', JSON.stringify(lists));
    const inG = lists.in || [], outG = lists.out || [];
    c.ok(inG.length > 0, 'Included has no catalog group');
    c.ok(inG.some((g) => g.group === a.catalog), `Included has no group for catalog ${a.catalog}`);
    c.ok(inG.some((g) => g.items.some((i) => i.level === 'schema' && i.fqn.startsWith(`${g.group}.`))), 'Included: no schema row under a catalog group');
    c.ok(inG.some((g) => g.items.some((i) => i.level === 'table' && i.fqn.split('.').length === 3 && i.fqn.startsWith(`${g.group}.`))), 'Included: no table row nested under a catalog group (catalog > schema > table)');
    for (const [side, groups] of [['Included', inG], ['Excluded', outG]]) for (const g of groups) for (const i of g.items) c.ok(i.fqn.startsWith(`${g.group}.`) || i.fqn === g.group, `${side}: ${i.fqn} sits under catalog group ${g.group}`);
    c.ok(await page.locator('[data-tree-lists]').count() === 1, 'Classify lists not shown');
    c.ok(await page.locator('[role=alert]:visible').count() === 0, 'an error alert is shown');
    a.excluded = outG.length;
    return c.failures;
  },
};
main(spec, import.meta.url);
