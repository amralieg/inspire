// REQ-777 (Amr): "where is the part where user click edit on the value box and see existing number formulas and choose to accept, recalculate or enter manually". Row check on the installed build: Edit on a value box opens the Edit value panel with Keep this number, Let me add manually, Recalculate.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-777', title: 'Value box Edit panel: keep, add manually, recalculate', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.waitForSelector('[data-value-box]', { timeout: 60000 });
    const calc = page.locator('[data-value-calculate]:visible').first();
    if (!(await page.locator('[data-value-edit]:visible').count()) && (await calc.count())) await calc.click().catch(() => {}); // a row with no value yet: Calculate, then Edit appears
    await page.locator('[data-value-edit]:visible').first().waitFor({ timeout: 240000 }).catch(() => {});
    a.edits = await page.locator('[data-value-edit]:visible').count();
    console.log(`EDIT_BUTTONS ${a.edits}`);
    await page.locator('[data-value-edit]:visible').first().click({ timeout: 20000 });
    const panel = page.getByRole('dialog', { name: 'Edit value' });
    await panel.waitFor({ timeout: 20000 });
    a.buttons = {};
    for (const n of ['Keep this number', 'Let me add manually', 'Recalculate']) a.buttons[n] = await panel.getByRole('button', { name: n }).count();
    a.panelText = (await panel.innerText()).slice(0, 400);
    console.log(`PANEL ${JSON.stringify(a.buttons)} ${JSON.stringify(a.panelText)}`);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.edits > 0, 'no visible Edit button on a value box');
    for (const [n, k] of Object.entries(a.buttons || {})) c.ok(k === 1, `button "${n}" count ${k}, want 1`);
    return c.failures;
  },
};
main(spec, import.meta.url);
