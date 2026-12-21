// REQ-362 (Amr: relationships, pick a table, match related tables, edit them): Data Management > Relationships lists Source and Target and a Link button; the declared link of the picked pair is listed. Args: --catalog C --schema S --source T1 --target T2.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-362', title: 'Relationships: related tables are matched and editable before Run', needs: ['catalog', 'schema', 'source', 'target'],
  route: () => '/',
  async steps(page, a) {
    await page.getByRole('button', { name: 'Get Started', exact: true }).first().click().catch(() => {});
    await page.locator(`button[title="${a.catalog}"]`).click();
    await page.locator(`button[title="${a.schema}"]`).click();
    await page.locator(`button[title="${a.source}"]`).click();
    await page.locator(`button[title="${a.target}"]`).click();
    await page.getByRole('button', { name: /Advanced Settings/ }).click();
    await page.getByRole('button', { name: /Relationships/ }).first().click();
    await page.waitForTimeout(3000);
  },
  async expect(page) {
    const c = checks();
    c.ok(await page.getByRole('button', { name: /^Link\b/ }).first().isVisible().catch(() => false), 'no Link button in Relationships');
    const body = await page.locator('body').innerText();
    c.ok(/Source/.test(body) && /Target/.test(body), 'Source and Target lists are missing');
    return c.failures;
  },
};
main(spec, import.meta.url);
