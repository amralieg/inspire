// REQ-776 (Amr): "keep the sliders, not hidden in edit; the user can click any box at the top, click Edit and go to the exact step that made the number". Row check on the installed build: the value wizard shows its sliders and inputs in view (never inside a closed <details>) and a formula box's Edit lands on the step that made it with an input focused.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-776', title: 'Value wizard: sliders visible on each step; formula box Edit lands on its step', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.waitForSelector('[data-value-box]', { timeout: 60000 });
    await page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click({ timeout: 20000 });
    const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
    const rc = d.getByRole('button', { name: /^Recalculate$/ });
    if (await rc.count()) { await rc.click({ timeout: 10000 }); await page.waitForTimeout(3000); }
    a.steps = []; a.edit = null;
    for (let i = 0; i < 14; i++) {
      await d.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
      const name = (await d.locator('ol[aria-label="Steps"] li[aria-current="step"]').first().innerText().catch(() => '')).replace(/^[✓\d\s]+/, '').replace(/\s+/g, ' ').trim();
      const page0 = await d.locator('[data-wizard-page]').first().getAttribute('data-wizard-page').catch(() => null);
      const sliders = d.locator('[data-wizard-page] [role=slider], [data-wizard-page] input[type=range]');
      const n = await sliders.count(); let hidden = 0;
      for (let k = 0; k < n; k++) if (!(await sliders.nth(k).isVisible()) || (await sliders.nth(k).evaluate((el) => !!el.closest('details:not([open])')))) hidden++;
      a.steps.push({ name, page: page0, sliders: n, hidden });
      if (/story/i.test(name) && !a.edit) {
        const box = d.locator('[data-formula-box] [data-formula-edit]');
        const boxes = await box.count();
        if (boxes) {
          await box.first().click({ timeout: 10000 }); await page.waitForTimeout(1500);
          const landed = await d.locator('[data-wizard-page]').first().getAttribute('data-wizard-page').catch(() => null);
          const focused = await page.evaluate(() => { const el = document.activeElement; return el?.tagName === 'INPUT' && !!el.closest('[data-wizard-page]'); });
          a.edit = { boxes, from: page0, landed, focused };
          const back = d.getByRole('button', { name: 'Back', exact: true }); if (await back.count()) await back.click({ timeout: 10000 });
          await page.waitForTimeout(1500);
        } else a.edit = { boxes: 0 };
      }
      const next = d.getByRole('button', { name: /^Next$/ });
      if (!(await next.count())) break;
      for (let t = 0; t < 120 && (await next.isDisabled()); t++) await page.waitForTimeout(1000);
      if (await next.isDisabled()) break;
      const before = await d.innerText(); await next.click();
      for (let t = 0; t < 120 && (await d.innerText()) === before; t++) await page.waitForTimeout(1000);
      await page.waitForTimeout(1500);
    }
    console.log('W776 ' + JSON.stringify({ steps: a.steps, edit: a.edit }));
  },
  async expect(page, a) {
    const c = checks();
    c.ok((a.steps || []).length >= 5, `only ${(a.steps || []).length} wizard steps seen`);
    c.ok((a.steps || []).some((s) => s.sliders > 0), 'no slider on any wizard step');
    for (const s of a.steps || []) c.ok(s.hidden === 0, `step "${s.name}" hides ${s.hidden} of ${s.sliders} sliders (folded or not visible)`);
    c.ok(a.edit && a.edit.boxes > 0, 'no formula box Edit on the story step');
    if (a.edit && a.edit.boxes > 0) { c.ok(a.edit.landed && a.edit.landed !== a.edit.from, `Edit stayed on ${a.edit.from}`); c.ok(a.edit.focused, 'Edit landed without an input focused'); }
    return c.failures;
  },
};
main(spec, import.meta.url);
