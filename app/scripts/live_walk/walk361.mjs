// REQ-361: Data Management shows Relationships then Data filter. Needs: --tables launch fixture (Launch page, one table picked). Written from the row's acceptance; syntax-checked only, never run against an installed App.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-361', title: 'Data Management shows Relationships then Data filter', needs: [],
  route: (a) => '/',
  async steps(page, a) { await page.getByRole('button', { name: 'Get Started', exact: true }).first().click().catch(() => {}); await page.getByRole('button', { name: /Advanced Settings/ }).click(); await page.getByRole('button', { name: /Focus on part of your data/ }).click(); },
  async expect(page, a) {
    const c = checks();
    await c.visible(page.locator('[data-data-management]'), 'no Data Management panel'); const h = await page.locator('[data-data-management] h3').allInnerTexts(); c.ok(JSON.stringify(h) === JSON.stringify(['Relationships', 'Data filter']), 'headings are ' + JSON.stringify(h)); const t = await page.locator('[data-data-management]').innerText().catch(() => ''); c.ok(!/Data Filters/.test(t), 'old name Data Filters is still shown');
    return c.failures;
  },
};
main(spec, import.meta.url);
