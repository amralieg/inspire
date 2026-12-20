// REQ-482: the Calculate value dialog shows motion at once (spinner within 100 ms of opening) and a "Still working. N s so far." line after 8 s.
// The plan request is held 12 s (page.route, then continued to the real App) so the loading state lasts long enough to measure on every run.
// Usage: --session <run id> --uc <use case title>.
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const SPIN = '[class*="animate-spin"]';
export const spec = {
  id: 'REQ-482', title: 'Calculate value dialog: spinner at once, still-working line after 8 s', needs: ['session', 'uc'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.route('**/api/inspire/value/case-plan', async (route) => { await new Promise((r) => setTimeout(r, 12000)); await route.continue().catch(() => {}); });
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    const all = page.getByText(/^Show all \d+/).first(); if (await all.isVisible().catch(() => false)) await all.click();
    const d = page.locator('[role=dialog]');
    const body = d.locator('[data-wizard-loading]');
    // A calculated value reopens with its saved plan (first ask only, CalculateValueDialog kept), so Next makes no plan request and no loading body shows;
    // a use case never calculated asks the plan (held 12 s) on Next. A calculated one can also ask fresh after picking a scope card that is not the pressed one.
    // So per use case (--uc first): open the dialog, pick another scope card when one exists, press Next, and keep the first one whose loading body appears.
    const titles = (await page.getByRole('checkbox', { name: UC_SELECT }).evaluateAll((es) => es.map((e) => (e.getAttribute('aria-label') || '').replace(/^Select /, '')))).filter(Boolean);
    const cardSel = '[data-scope-choice]:not([data-scope-choice="filter"])[aria-pressed="false"]';
    const next = d.getByRole('button', { name: /^Next/ }).first();
    let t0 = 0; let shown = false; const tried = [];
    for (const title of [a.uc, ...titles.filter((t) => t !== a.uc)]) {
      await page.getByText(title, { exact: true }).first().click();
      await page.locator('[data-value-calculate-again]').or(page.getByRole('button', { name: /^Calculate value/ })).first().click();
      await d.waitFor({ timeout: 20000 });
      await d.locator('[data-wizard-page]').first().waitFor({ timeout: 60000 });
      const cards = d.locator(cardSel);
      if (await cards.first().waitFor({ timeout: 3000 }).then(() => true, () => false)) {
        const pick = cards.locator('xpath=self::*[@data-scope-choice="all"]');
        await ((await pick.count()) ? pick : cards).first().click();
        await page.waitForTimeout(1500);
      }
      await page.waitForFunction(() => { const b = [...document.querySelectorAll('[role=dialog] button')].find((x) => /^Next/.test(x.textContent || '')); return b && !b.disabled; }, null, { timeout: 30000 });
      await next.click();
      t0 = Date.now();
      shown = await body.waitFor({ timeout: 5000 }).then(() => true, () => false);
      tried.push(title);
      if (shown) { this.uc = title; break; }
      await page.keyboard.press('Escape'); await d.waitFor({ state: 'hidden', timeout: 10000 }).catch(() => {});
    }
    if (!shown) throw new Error(`no use case shows the loading body after Next (${tried.length} tried: saved plans reopen without a plan ask)`);
    this.msToBody = Date.now() - t0;
    this.spinNow = await d.locator(SPIN).count();
    this.footerNow = await d.locator('[data-preview-state]').locator(SPIN).count();
    this.stillAt0 = await d.locator('[data-busy-still]').count();
    await d.locator('[data-busy-still]').first().waitFor({ timeout: 12000 }).catch(() => {});
  },
  async expect(page) {
    const c = checks(); const d = page.locator('[role=dialog]');
    c.ok(this.msToBody != null && this.msToBody <= 100, `loading body took ${this.msToBody} ms to appear after the loading state began (limit 100)`);
    c.ok(this.spinNow >= 1, 'no spinning element in the dialog while loading');
    c.ok(this.footerNow >= 1, 'footer "Calculating" has no spinner');
    c.ok(this.stillAt0 === 0, 'still-working line shown at 0 s');
    c.ok(/Still working\. \d+ s so far\./.test(await d.innerText()), 'no "Still working. N s so far." line after 8 s');
    return c.failures;
  },
};
main(spec, import.meta.url);
