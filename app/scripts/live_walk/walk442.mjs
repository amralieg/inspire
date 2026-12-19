// REQ-442: the Value wizard offers "Calculate now" on its first page; pressing it saves a Provisional estimate and opens the Save step with the total.
// Usage: --session <Discover session id> [--uc <use case title; default the first use case>].
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const spec = {
  id: 'REQ-442', title: 'Value wizard: Calculate now on the first page opens the Save step', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    console.log('asset', await page.evaluate(() => [...document.scripts].map((s) => s.src).filter((s) => /index-/.test(s)).join(',')));
    if (a.uc) await page.getByText(a.uc, { exact: true }).first().click();
    // A use case with no number shows "Calculate value" (opens the wizard); one already valued shows "Edit value" (opens a choice dialog: Recalculate opens the wizard).
    const fresh = page.getByRole('button', { name: /^Calculate value/ });
    if (await fresh.count()) await fresh.first().click(); else await page.getByRole('button', { name: /^Edit value/ }).first().click();
    const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
    const recalc = d.getByRole('button', { name: 'Recalculate', exact: true });
    if (await recalc.count()) await recalc.click();
    const btn = d.getByRole('button', { name: 'Calculate now', exact: true });
    await btn.waitFor({ timeout: 30000 });
    // The button is off while go/inspire reads the data (its title says so); the row is that it turns on, on the first page, with no step taken.
    await d.locator('[data-wizard-page="data"]').waitFor({ timeout: 30000 });
    await page.waitForFunction(() => [...document.querySelectorAll('[role=dialog] button')].some((b) => b.textContent.trim() === 'Calculate now' && !b.disabled), null, { timeout: 60000 }).catch(() => {});
    a._firstPageNow = await btn.isEnabled() && await d.locator('[data-wizard-page="data"]').count() > 0;
    await btn.click();
    await d.locator('[data-wizard-page="save"]').waitFor({ timeout: 60000 });
    await d.locator('[data-save-total]').filter({ hasText: /\$/ }).waitFor({ timeout: 30000 }).catch(() => {});
  },
  async expect(page, a) {
    const c = checks(); const d = page.locator('[role=dialog]');
    if (!(await c.visible(d, 'Value dialog not open'))) return c.failures;
    c.ok(a._firstPageNow, 'Calculate now was disabled on the first page');
    c.ok(await d.locator('[data-wizard-page="save"]').count() > 0, 'Save step not shown after Calculate now');
    const t = await d.locator('[data-save-total]').first().innerText().catch(() => '');
    c.ok(/\$/.test(t), `Save step shows no total: "${t.slice(0, 80)}"`);
    c.ok(/Provisional estimate/.test(t), 'Save step does not say Provisional estimate');
    c.ok(await d.locator('[role=alert]').count() === 0, 'dialog shows an error alert');
    return c.failures;
  },
};
main(spec, import.meta.url);
