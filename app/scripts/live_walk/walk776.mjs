// REQ-776 (Amr): "you need to keep the sliders, not hidden in edit, user can click on any box at the top click edit and go to the exact step that made the number and work in it". Row check on the installed build: open the value wizard from a value box, a slider shows on a step with no fold, and Edit on a formula box lands on a step with an input focused.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-776', title: 'Wizard sliders visible; Edit on a formula box lands on its step', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.waitForSelector('[data-value-box]', { timeout: 120000 });
    const opener = page.locator('[data-value-edit]:visible, [data-value-calculate]:visible').first();
    await opener.waitFor({ timeout: 240000 });
    const editing = (await opener.getAttribute('data-value-edit')) !== null;
    await opener.click();
    if (editing) await page.getByRole('button', { name: 'Recalculate' }).click();
    const dialog = page.getByRole('dialog', { name: /^Calculating Value at Stake for / });
    await dialog.waitFor({ timeout: 30000 });
    a.sliders = 0; a.foldedSliders = 0; a.pages = [];
    for (let i = 0; i < 9; i += 1) {
      const slider = dialog.locator('input[type="range"]:visible');
      if (await slider.count()) { a.sliders = await slider.count(); a.foldedSliders = await slider.evaluateAll((els) => els.filter((e) => e.closest('details')).length); break; }
      const nxt = dialog.getByRole('button', { name: 'Next', exact: true });
      if (!(await nxt.count()) || !(await nxt.isEnabled())) break;
      await nxt.click(); await page.waitForTimeout(800);
    }
    console.log(`SLIDERS ${a.sliders} folded ${a.foldedSliders}`);
    a.bar = await dialog.locator('[data-value-formula-bar]').count();
    const edits = dialog.locator('[data-formula-edit]');
    a.editButtons = await edits.count();
    if (a.editButtons) {
      await edits.first().click({ timeout: 15000 });
      await page.waitForTimeout(800);
      a.landed = await page.evaluate(() => { const el = document.activeElement; const p = el?.closest('[data-wizard-page]'); return { tag: el?.tagName, page: p?.getAttribute('data-wizard-page') || null }; });
    }
    console.log(`BAR ${a.bar} EDITS ${a.editButtons} LANDED ${JSON.stringify(a.landed)}`);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.sliders > 0, 'no visible slider on any wizard step');
    c.ok(a.foldedSliders === 0, `${a.foldedSliders} slider(s) hidden in a fold`);
    c.ok(a.bar > 0, 'no formula bar in the wizard');
    c.ok(a.editButtons > 0, 'no Edit button on a formula box');
    c.ok(a.landed?.page && a.landed?.tag === 'INPUT', `Edit did not land on a step input: ${JSON.stringify(a.landed)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
