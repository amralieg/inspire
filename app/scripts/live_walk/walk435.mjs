// REQ-435: the value box can be edited after a value exists, and the Calculate value dialog offers the five value parts that are not in the data.
// Usage: --session <run id> [--uc <use case title>] (default: the first use case listed). Steps: open Calculate value, check the five parts, fill two, calculate; then Edit value, add a number by hand, save.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const PARTS = ['Time saved', 'People productivity', 'Revenue uplift', 'Cost cut', 'Risk avoided'];
export const spec = {
  id: 'REQ-435', title: 'Value box re-editable; five non-data value parts', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const s = a.state || (a.state = {});
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    if (!a.uc) a.uc = (await page.getByRole('checkbox', { name: UC_SELECT }).first().getAttribute('aria-label')).replace(/^Select /, '');
    await page.getByText(a.uc, { exact: true }).first().click();
    await page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
    const sec = d.locator('section[aria-label="Value that is not in your data"]');
    s.sectionShown = await sec.count() > 0;
    s.parts = [];
    for (const p of PARTS) s.parts.push([p, await sec.getByText(p, { exact: true }).count() > 0]);
    const part = async (label, fills) => {
      await sec.getByRole('button', { name: new RegExp(label) }).first().click();
      for (const [id, v] of Object.entries(fills)) await sec.locator(`#vd-${id}`).fill(String(v));
    };
    await part('Time saved', { 'time_saved-events_per_year': 1000, 'time_saved-people': 2, 'time_saved-hours_saved': 1, 'time_saved-cost_per_hour': 50 });
    await part('Cost cut', { 'cost_cut-spend_per_year': 100000, 'cost_cut-cut_pct': 5 });
    await page.screenshot({ path: `${a.out}/shots/REQ-435_dialog_${page.viewportSize().width}.png` }).catch(() => {});
    for (let i = 0; i < 4 && !(await page.locator('[data-value-box-state]:not([data-value-calculate])').count()); i++) {
      await d.getByRole('button', { name: /^(Next|Calculate|Done|Finish|Save)/ }).last().click({ timeout: 8000 }).catch(() => {});
      await page.waitForTimeout(6000);
    }
    await page.waitForTimeout(8000);
    s.boxAfterCalc = await page.locator('[data-value-amount]').first().innerText().catch(() => '');
    s.editVisible = await page.locator('[data-value-edit]').first().isVisible().catch(() => false);
    await page.locator('[data-value-edit]').first().click({ timeout: 15000 });
    const panel = page.locator('[data-value-edit-panel]'); await panel.waitFor({ timeout: 15000 });
    s.panelButtons = await panel.getByRole('button').allInnerTexts();
    await panel.getByRole('button', { name: 'Let me add manually' }).click();
    await panel.locator('input').first().fill('123456');
    await panel.getByRole('button', { name: 'Save' }).click();
    await page.waitForTimeout(6000);
    s.boxAfterEdit = await page.locator('[data-value-amount]').first().innerText().catch(() => '');
    console.log(`REQ435 ${JSON.stringify(s)}`);
  },
  async expect(page, a) {
    const c = checks(); const s = a.state || {};
    c.ok(s.sectionShown, 'the "Value that is not in your data" section is missing from the Calculate dialog');
    for (const [p, ok] of s.parts || []) c.ok(ok, `value part missing: ${p}`);
    c.ok(s.editVisible, 'no Edit value button on the box after a value exists');
    c.ok((s.panelButtons || []).some((t) => /Let me add manually/.test(t)) && (s.panelButtons || []).some((t) => /Recalculate/.test(t)), `Edit value panel lacks its choices: ${JSON.stringify(s.panelButtons)}`);
    c.ok(/123/.test(s.boxAfterEdit || '') && s.boxAfterEdit !== s.boxAfterCalc, `box did not show the hand-typed number: calc=${s.boxAfterCalc} edit=${s.boxAfterEdit}`);
    c.ok(await page.locator('[data-value-edit]').first().isVisible().catch(() => false), 'box is not re-editable after the edit');
    return c.failures;
  },
};
main(spec, import.meta.url);
