// REQ-UPG-01: settings-selection rows. On a use case with saved value answers (carried over an upgrade), the Value dialog's data page lists
// "How the MVP measures it" with one read-only row per setting, and Edit shows the editor, Keep hides it again.
// Usage: --session <run id with a saved value> --uc <use case title with saved answers>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-UPG-01-settings', title: 'Value dialog data page: How the MVP measures it lists the saved settings; Edit and Keep work', needs: ['session', 'uc'],
  // The "How the MVP measures it" section is given to the Value dialog only by the build wizard (ImplementWizard passes `measure`), so the walk
  // opens /#/build and the Review & build step; the review drawer's Value dialog has no such section.
  route: (a) => `/#/build/${a.session}`,
  async steps(page, a) {
    const uc = page.getByText(a.uc, { exact: true }).first();
    if (await uc.count()) await uc.click().catch(() => {});
    const btn = page.locator('[data-build-custom], button:has-text("Start Use Case MVP with Genie")').first();
    // A refused session (403) or an unreadable source shows its text instead of the button: say what the page showed.
    await btn.waitFor({ state: 'visible', timeout: 90000 }).catch(async (e) => { throw new Error(`${e.message.split('\n')[0]} page said: ${(await page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 400)}`); });
    await btn.click();
    await page.locator('[data-step-go]').first().waitFor({ timeout: 60000 });
    await page.locator('[data-step-go="summary"]').first().click();
    await page.waitForTimeout(2500);
    // A measured use case shows the section on the page; any other opens it from the Value box (Edit value / Calculate value), a dialog data page.
    if (!(await page.locator('[data-measure-settings]:visible').count())) {
      await page.locator('[data-mvp-value] button:has-text("Edit"), [data-mvp-value] [data-value-calculate]').first().click({ timeout: 30000 }).catch(() => {});
    }
    for (let i = 0; i < 6 && !(await page.locator('[data-measure-settings]').count()); i++) { await page.getByRole('button', { name: /^Next/ }).first().click({ timeout: 8000 }).catch(() => {}); await page.waitForTimeout(2500); }
    const s = page.locator('[data-measure-settings]').first();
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
