// REQ-782: the Value wizard step "Your adjustments": add a factor (name, adds an amount or changes by a percent, raises or lowers, total or one kind), see its counted amount and the before/after summary.
// Usage: --session <run id> [--uc <use case title>] (without --uc the first use case row is walked).
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const spec = {
  id: 'REQ-782', title: 'Value wizard step "Your adjustments": add factors, amount and percent, counted in the total', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    const uc = a.uc || String(await page.getByRole('checkbox', { name: UC_SELECT }).first().getAttribute('aria-label')).replace(/^Select /, '');
    await page.getByText(uc, { exact: true }).first().click();
    // the open use case drawer is last in the DOM: the first match is a list row under its overlay
    await page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).last().click();
    const d = page.locator('[role=dialog]').last();
    await d.waitFor({ timeout: 20000 });
    // the Discover run already values every row, so Edit value opens the summary; Recalculate there opens the wizard (never Accept and save)
    const rc = d.getByRole('button', { name: /^Recalculate$/ });
    if (await rc.count()) { await rc.click(); await page.waitForTimeout(3000); }
    for (let i = 0; i < 10 && !(await d.locator('[data-wizard-page="adjustments"]').count()); i++) {
      await d.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
      const next = d.getByRole('button', { name: /^Next$/ });
      if (!(await next.count())) break;
      for (let t = 0; t < 120 && await next.isDisabled(); t++) await page.waitForTimeout(1000);
      if (await next.isDisabled()) break;
      const before = await d.innerText();
      await next.click({ timeout: 15000 });
      for (let t = 0; t < 120 && (await d.innerText()) === before; t++) await page.waitForTimeout(1000);
      await page.waitForTimeout(1500);
    }
    await d.locator('[data-adj-add]').click();
    const r1 = d.locator('[data-adjustment-row]').first();
    await r1.locator('[data-adj-field=name]').fill('Branch network');
    await r1.locator('[data-adj-field=value]').fill('50000');
    await d.locator('[data-adj-add]').click();
    const r2 = d.locator('[data-adjustment-row]').nth(1);
    await r2.locator('[data-adj-field=name]').fill('Market slowdown');
    await r2.locator('[data-adj-field=how]').selectOption('pct');
    await r2.locator('[data-adj-field=dir]').selectOption('down');
    await r2.locator('[data-adj-field=value]').fill('10');
    await page.waitForTimeout(10000);
  },
  async expect(page) {
    const c = checks(); const d = page.locator('[role=dialog]').last();
    if (!(await c.visible(d.locator('[data-wizard-page="adjustments"]'), 'Your adjustments step not reached'))) return c.failures;
    c.ok(await d.locator('[data-adjustment-row]').count() === 2, 'expected 2 adjustment rows');
    c.ok(/Your adjustments/i.test(await d.innerText()), 'no "Your adjustments" title');
    await c.visible(d.locator('[data-adj-summary]'), 'no before/after summary');
    const amts = await d.locator('[data-adj-amount]').allInnerTexts();
    c.ok(amts.length === 2 && amts.every((t) => /[+-]/.test(t)), `amounts not counted: ${amts.join(' | ')}`);
    c.ok(await d.locator('[role=alert]').count() === 0, 'dialog shows an error alert');
    return c.failures;
  },
};
main(spec, import.meta.url);
