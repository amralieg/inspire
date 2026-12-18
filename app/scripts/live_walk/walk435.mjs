// REQ-435: the value box can be edited after a value exists, and the Calculate value wizard offers the five value parts that are not in the data.
// The parts are the wizard's Kinds (one "Include <part>" tick each, REQ-544); the old single-dialog "Value that is not in your data" section no longer exists.
// Usage: --session <run id> --uc <use case title>. Steps: open Calculate value, read the Kinds, tick Time saved and Cost cut, fill their pages, Accept and save; then Edit value, add a number by hand, save.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const PARTS = ['Time saved', 'People productivity', 'Revenue uplift', 'Cost cut', 'Risk avoided'];
// Pure: every wrong thing in the state a walk collected (kinds = the labels of the Include ticks on the Kinds page).
export const problemsOf = (s) => {
  const out = [];
  if (!(s.kinds || []).length) out.push('the Kinds page of the Calculate value wizard lists no kind to include');
  for (const p of PARTS) if (!(s.kinds || []).includes(p)) out.push(`value part missing from the Kinds page: ${p}`);
  if (!s.editVisible) out.push('no Edit value button on the box after a value exists');
  if (!((s.panelButtons || []).some((t) => /Let me add manually/.test(t)) && (s.panelButtons || []).some((t) => /Recalculate/.test(t)))) out.push(`Edit value panel lacks its choices: ${JSON.stringify(s.panelButtons)}`);
  if (!(/123/.test(s.boxAfterEdit || '') && s.boxAfterEdit !== s.boxAfterCalc)) out.push(`box did not show the hand-typed number: calc=${s.boxAfterCalc} edit=${s.boxAfterEdit}`);
  if (!s.editVisibleAfter) out.push('box is not re-editable after the edit');
  return out;
};
export const spec = {
  id: 'REQ-435', title: 'Value box re-editable; five non-data value parts', needs: ['session', 'uc'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const s = a.state || (a.state = {});
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    await page.getByText(a.uc, { exact: true }).first().click();
    await page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
    const recalc = d.getByRole('button', { name: /^Recalculate$/ });
    if (await recalc.count()) await recalc.click();
    await d.locator('ol[aria-label="Steps"]').first().waitFor({ timeout: 60000 });
    const next = async () => {
      await d.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
      const n = d.getByRole('button', { name: /^Next$/ }); await n.waitFor({ state: 'visible', timeout: 20000 });
      for (let t = 0; t < 120 && await n.isDisabled(); t++) await page.waitForTimeout(1000);
      const before = await d.innerText(); await n.click();
      for (let t = 0; t < 120 && (await d.innerText()) === before; t++) await page.waitForTimeout(1000);
    };
    const kindsPage = d.locator('[data-wizard-page="kinds"]');
    for (let i = 0; i < 6 && !(await kindsPage.count()); i++) await next();
    await kindsPage.waitFor({ timeout: 30000 });
    s.kinds = (await kindsPage.locator('input[type=checkbox][aria-label^="Include "]').evaluateAll((es) => es.map((e) => e.getAttribute('aria-label').replace(/^Include /, ''))));
    await page.screenshot({ path: `${a.out}/shots/REQ-435_kinds_${page.viewportSize().width}.png` }).catch(() => {});
    for (const p of ['Time saved', 'Cost cut']) { const box = kindsPage.getByRole('checkbox', { name: `Include ${p}`, exact: true }); if (await box.count() && !(await box.isChecked())) await box.check(); }
    for (let i = 0; i < 14 && !(await d.getByRole('button', { name: /^Accept and save/ }).count()); i++) {
      await next();
      const page_ = d.locator('[data-wizard-page^="driver:"]');
      if (await page_.count()) { const ins = page_.locator('input[type=number]'); for (let k = 0; k < await ins.count(); k++) await ins.nth(k).fill('10').catch(() => {}); }
    }
    await d.getByRole('button', { name: /^Accept and save/ }).first().click();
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
    s.editVisibleAfter = await page.locator('[data-value-edit]').first().isVisible().catch(() => false);
    await page.screenshot({ path: `${a.out}/shots/REQ-435_${page.viewportSize().width}.png` }).catch(() => {});
    console.log(`REQ435 ${JSON.stringify(s)}`);
  },
  async expect(page, a) {
    const c = checks();
    for (const m of problemsOf(a.state || {})) c.ok(false, m);
    return c.failures;
  },
};
main(spec, import.meta.url);
