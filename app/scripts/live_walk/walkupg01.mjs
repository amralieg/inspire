// REQ-UPG-01: settings-selection rows. On a use case with saved value answers (carried over an upgrade), the Value dialog's data page lists
// "How the MVP measures it" with one read-only row per setting, and Edit shows the editor, Keep hides it again.
// Usage: --session <run id with a saved value> --uc <use case title with saved answers>.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const spec = {
  id: 'REQ-UPG-01-settings', title: 'Value dialog data page: How the MVP measures it lists the saved settings; Edit and Keep work', needs: ['session', 'uc'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    await page.getByText(a.uc, { exact: true }).first().click();
    // Only the Value box buttons: a bare /^Edit/ also matches the use case title's Edit pencil in the list row, which the open drawer covers (click timeout).
    const valueBtns = page.getByRole('button', { name: /^(Calculate value|Edit value)/ });
    await valueBtns.first().waitFor({ timeout: 30000 });
    let clicked = false; // the list row's own box sits under the drawer: click the one that is the top element at its centre
    for (let i = 0, n = await valueBtns.count(); i < n && !clicked; i++) {
      const b = valueBtns.nth(i);
      if (await b.evaluate((el) => { const r = el.getBoundingClientRect(); const t = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return !!t && el.contains(t); }).catch(() => false)) { await b.click({ timeout: 20000 }); clicked = true; }
    }
    if (!clicked) await valueBtns.last().click({ timeout: 20000 });
    const dlg = page.locator('[role=dialog]'); await dlg.waitFor({ timeout: 20000 });
    for (let i = 0; i < 6 && !(await dlg.locator('[data-measure-settings]').count()); i++) { await page.getByRole('button', { name: /^Next/ }).first().click({ timeout: 8000 }).catch(() => {}); await page.waitForTimeout(2500); }
    const s = dlg.locator('[data-measure-settings]').first();
    await s.waitFor({ state: 'attached', timeout: 30000 }).catch(() => {});
    this.found = await s.count();
    if (!this.found) return;
    if (await s.evaluate((el) => el.tagName === 'DETAILS' && !el.open).catch(() => false)) await s.locator('summary').click();
    await page.waitForTimeout(800);
    this.rows = await s.locator('[data-measure-row]').evaluateAll((els) => els.map((e) => [e.getAttribute('data-measure-row'), e.innerText.replace(/\s+/g, ' ').trim()]));
    await page.screenshot({ path: `${a.out}/shots/REQ-UPG-01-settings_${a.viewport || page.viewportSize().width}_rows.png` }).catch(() => {});
    await s.locator('[data-option-card="edit"]').first().click(); await page.waitForTimeout(1500);
    this.editor = await s.locator('[data-measure-editor]').count();
    await s.locator('[data-option-card="keep"]').first().click(); await page.waitForTimeout(800);
    this.afterKeep = await s.locator('[data-measure-editor]').count();
  },
  async expect(page) {
    const c = checks();
    if (!c.ok(this.found > 0, 'no "How the MVP measures it" section reached from Edit on the Value dialog')) return c.failures;
    c.ok(this.rows.length >= 3, `fewer than 3 setting rows: ${JSON.stringify(this.rows)}`);
    c.ok(this.rows.every(([, t]) => t.length > 3), `an empty setting row: ${JSON.stringify(this.rows)}`);
    c.ok(this.editor === 1, `Edit did not show the editor (${this.editor})`);
    c.ok(this.afterKeep === 0, `Keep did not hide the editor (${this.afterKeep})`);
    console.log('ROWS', JSON.stringify(this.rows));
    return c.failures;
  },
};
main(spec, import.meta.url);
