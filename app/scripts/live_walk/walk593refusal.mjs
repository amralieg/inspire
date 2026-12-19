// C87-593A-REFUSAL (REQ-593a): on the Data step (Let me choose), a table the signed-in person cannot read stays listed, is not Accessible, cannot be ticked, and says who to ask for SELECT.
// Usage: --catalog C --schema S --unreadable C.S.T (a table the walk identity cannot read) [--readable C.S.T2 (one it can)].
import { checks, main } from './rowwalk.mjs';
import { expandSchemaName } from './walkpick.mjs';
export const spec = {
  id: 'R01_593a_refusal', title: 'Data step: unreadable table is marked, not tickable, names who to ask', needs: ['catalog', 'schema', 'unreadable'],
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
    await page.getByRole('button', { name: expandSchemaName(a.schema) }).click(); await settle(4000);
  },
  async expect(page, a) {
    const c = checks();
    const row = page.locator(`[data-grid-row="${a.unreadable}"]`);
    // The grid keeps locked rows behind one toggle (marked, not hidden): open it before looking for the row.
    if (!(await row.count())) { const t = page.locator('[data-grid-locked-toggle]').first(); if (await t.count()) { await t.click(); await page.waitForTimeout(1500); } }
    c.ok(await row.count() === 1, `the unreadable table ${a.unreadable} is not listed (it must be marked, never hidden)`);
    if (await row.count()) {
      const text = await row.innerText();
      c.ok(!/Accessible/.test(text), `row reads Accessible: ${text.replace(/\s+/g, ' ')}`);
      c.ok(await row.getByRole('checkbox').count() === 0, 'row can be ticked');
      c.ok(/No access/.test(text), `row does not say No access: ${text.replace(/\s+/g, ' ')}`);
      c.ok(/Ask .* for SELECT/.test(text), `row does not say who to ask for SELECT: ${text.replace(/\s+/g, ' ')}`);
      const clipped = await row.evaluate((r) => { const box = r.getBoundingClientRect(); return [...r.querySelectorAll('[data-grid-ask],button')].filter((e) => e.getBoundingClientRect().right > box.right + 1 || e.getBoundingClientRect().right > innerWidth).map((e) => e.textContent.trim().slice(0, 30)); });
      c.ok(!clipped.length, `row content is cut off at the right edge: ${clipped.join(' | ')}`);
      console.log('ROW', a.unreadable, text.replace(/\s+/g, ' '));
    }
    if (a.readable) {
      const ok = page.locator(`[data-grid-row="${a.readable}"]`);
      c.ok(await ok.getByRole('checkbox').count() === 1, `readable table ${a.readable} cannot be ticked`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
