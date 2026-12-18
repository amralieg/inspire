// c104w17 (REQ-037, REQ-1135): the App service principal cannot read the picked catalog; the Data step says so (no-read refusal) before any Start. Based on walk593refusal.
// C87-593A-REFUSAL (REQ-593a): on the Data step (Let me choose), a table the signed-in person cannot read stays listed, is not Accessible, cannot be ticked, and says who to ask for SELECT.
// Usage: --catalog C --schema S --unreadable C.S.T (a table the walk identity cannot read) [--readable C.S.T2 (one it can)].
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'R37_noread_refusal', title: 'Data step: unreadable table is marked, not tickable, names who to ask', needs: ['catalog', 'schema'],
  route: () => '/#/home',
  async steps(page, a) {
    const settle = (ms) => page.waitForTimeout(ms);
    console.log('ASSETS', (await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()))).join(' '));
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Refusal walk');
    const next = async () => { const b = page.getByRole('button', { name: /^Next/ }).first(); for (let k = 0; k < 60 && (await b.isDisabled()); k++) await settle(1000); await b.click(); await settle(2500); };
    if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click();
    await next();
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(); }
    await page.locator('[data-wiz-step=data]').waitFor({ timeout: 60000 });
    await page.locator('[data-wiz-kind=choose]').click(); await settle(3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    await page.getByRole('button', { name: `Expand ${a.catalog}`, exact: true }).waitFor({ timeout: 120000 });
    await page.getByRole('button', { name: `Expand ${a.catalog}`, exact: true }).click(); await settle(3000);
    await page.locator(`tr[data-grid-row="${a.catalog}.${a.schema}"]`).getByRole('button', { name: /^Expand/ }).click(); await settle(4000);
  },
  async expect(page, a) {
    const c = checks();
    const row = page.locator('[data-grid-row$=".items"], tr', { hasText: /No access/ }).first();
    const text = await row.innerText().catch(() => '');
    c.ok(/No access/.test(text) && /for SELECT/.test(text), `no "No access ... for SELECT" refusal row on the Data step (${a.catalog}.${a.schema}): ${text.slice(0, 80)}`);
    c.ok(await row.getByRole('button', { name: /Request/ }).count() > 0, 'refusal row has no Request button');
    c.ok(await row.locator('input[type=checkbox]').count() === 0 || await row.locator('input[type=checkbox]').first().isDisabled(), 'the refused table can be ticked');
    c.ok(await page.getByRole('button', { name: /^Next/ }).first().isDisabled(), 'Next is enabled with nothing readable picked');
    c.ok(await page.getByRole('button', { name: /Build it Now|Start Use Case/ }).count() === 0, 'a Start/Build button is already offered');
    return c.failures;
  },
};
main(spec, import.meta.url);
