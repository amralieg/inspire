// REQ-1333: an rc App where the GRANT BROWSE is refused: the Start wizard catalog list shows the Permission Required dialog naming GRANT BROWSE with Copy, no raw error.
// Usage: no arguments (needs an App whose BROWSE grant was refused at install).
import { main } from './rowwalk.mjs';
import { PERMISSION_DIALOG, clean } from './walknw.mjs';
export const spec = {
  id: 'REQ-1333', title: 'BROWSE refusal shows Permission Required naming GRANT BROWSE with Copy, no raw error', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await page.waitForTimeout(3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await page.waitForTimeout(2000);
    await page.getByLabel('Business Name', { exact: true }).fill('NEWWALK');
    for (let i = 0; i < 3 && !(await page.locator('[data-wiz-step=data]').count()) && !(await page.locator(PERMISSION_DIALOG).count()); i++) {
      if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click();
      const b = page.getByRole('button', { name: /^Next/ }).first(); for (let k = 0; k < 60 && (await b.isDisabled()); k++) await page.waitForTimeout(1000); await b.click(); await page.waitForTimeout(2500);
    }
    if (await page.locator('[data-wiz-kind=choose]').count()) await page.locator('[data-wiz-kind=choose]').click();
    await page.locator(PERMISSION_DIALOG).first().waitFor({ timeout: 120000 }).catch(() => {});
    const adv = page.locator('[data-permission-advanced] > summary');
    if (await adv.count()) { if (!(await page.locator('[data-permission-advanced]').evaluate((e) => e.open))) await adv.click(); }
    a.facts = { dialog: await page.locator(PERMISSION_DIALOG).count() ? clean(await page.locator(PERMISSION_DIALOG).first().innerText()) : '', copy: await page.getByRole('button', { name: /^Copy$|^Copied$/ }).count(), body: clean(await page.locator('body').innerText()) };
  },
  async expect(_p, a) {
    const f = a.facts || { dialog: '', copy: 0, body: '' }; const out = [];
    if (!f.dialog) return ['no Permission Required dialog after the BROWSE refusal'];
    if (!/GRANT BROWSE/i.test(f.dialog)) out.push(`dialog does not name GRANT BROWSE: ${f.dialog.slice(0, 160)}`);
    if (!f.copy) out.push('dialog has no Copy button');
    if (/PERMISSION_DENIED|Traceback|"error_code"|\{"/.test(f.body)) out.push('a raw error is shown');
    return out;
  },
};
main(spec, import.meta.url);
