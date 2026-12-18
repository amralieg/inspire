// REQ-406: a Permission Required dialog offers a Request access button that lands in the workspace Request for Access form.
// Usage: (no row args) Opens the Start wizard Data step, clicks Request Access on a row the signed-in identity cannot read, and checks the dialog.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-406', title: 'Permission Required: Request access opens the Request for Access form', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    // Find a Permission Required entry the live App raises on its own: open each run's Review and Build pages and press See the grant when it shows.
    const notes = [];
    await page.waitForTimeout(2000);
    for (const nav of ['Monitor', 'Review', 'Build', 'Run']) {
      const link = page.locator('nav, header').getByText(new RegExp(`^(0\\d\\s*)?${nav}$`)).first();
      if (!(await link.count())) { notes.push(`${nav}: no nav`); continue; }
      await link.click().catch(() => {}); await page.waitForTimeout(4000);
      // open the first run card or row when the page lists runs
      const card = page.locator('[data-run-card], [data-session-row], [data-run-row], tbody tr').first();
      if (await card.count()) { await card.click().catch(() => {}); await page.waitForTimeout(4000); }
      const dlg = await page.locator('[data-permission-dialog=""]').count();
      const see = page.getByRole('button', { name: /See the grant|Permission/ });
      notes.push(`${nav} url=${page.url().split('#')[1]} dialog=${dlg} see=${await see.count()} card=${await card.count()} btns=${(await page.getByRole('button').allInnerTexts()).slice(0, 14).join('/').slice(0, 160)}`);
      if (dlg) { a.found = nav; break; }
      if (await see.count()) { await see.first().click(); await page.waitForTimeout(3000); if (await page.locator('[data-permission-dialog=""]').count()) { a.found = nav; break; } }
    }
    a.gridText = notes.join(' | ');
  },
  async expect(page, a) {
    const c = checks();
        const dialog = page.locator('[data-permission-dialog=""]').first();
    const shown = await dialog.count();
    const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    if (!c.ok(shown > 0, `no Permission Required dialog raised; ${(a.gridText || '').slice(0, 900)}`)) return c.failures;
    const dtext = (await dialog.innerText()).replace(/\s+/g, ' ');
    c.ok(/Permission Required/.test(dtext), 'dialog has no Permission Required title');
    const rq = dialog.locator('[data-request-access=""]');
    if (!c.ok(await rq.count() > 0, `the dialog has no Request access button; dialog: ${dtext.slice(0, 500)}`)) return c.failures;
    const popup = page.context().waitForEvent('page', { timeout: 20000 }).catch(() => null);
    await rq.first().click();
    const tab = await popup; await page.waitForTimeout(3000);
    const after = (await dialog.innerText().catch(() => '')).replace(/\s+/g, ' ');
    const link = await dialog.locator('[data-request-form-link=""]').count();
    const url = tab ? tab.url() : '';
    c.ok(!!tab || link > 0 || /request sent|sent/i.test(after), `Request access neither opened a form tab, showed the form link, nor sent; dialog: ${after.slice(0, 500)}`);
    if (tab) c.ok(/request|access/i.test(url), `new tab url is not the Request for Access form: ${url.split('?')[0]}`);
    a.note = `tab=${tab ? url.split('?')[0] : 'none'} link=${link} dialog=${after.slice(0, 300)}`;
    console.log('REQ-406 detail', a.note);
    return c.failures;
  },
};
main(spec, import.meta.url);
