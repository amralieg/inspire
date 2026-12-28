// REQ-782: the Value dialog has a "Your adjustments" step where the person adds a factor (name, amount or percent) that Inspire did not consider.
// Read only: opens the dialog on the first use case, walks Next to "Your adjustments", adds one factor row, checks the row and its fields show, never presses Accept and save.
// Usage: [--session <session id>] (default: the demo run) [--uc <use case title>].
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
const current = (d) => d.locator('ol[aria-label="Steps"] li[aria-current="step"]').first().innerText().then((t) => t.replace(/^[✓\d\s]+/, '').trim()).catch(() => '');
export const spec = {
  id: 'REQ-782', title: 'Value dialog: "Your adjustments" step adds a customer factor', needs: [],
  route: (a) => (a.session ? `/#/review/${a.session}` : '/#/demo/kinds-retail/review'),
  async steps(page, a) {
    a.seen = [];
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 }).catch(() => {});
    if (a.uc) await page.getByText(a.uc, { exact: true }).first().click();
    await page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
    const rc = d.getByRole('button', { name: /^Recalculate$/ });
    if (await rc.count()) { await rc.click(); await page.waitForTimeout(3000); }
    for (let i = 0; i < 8; i++) {
      await d.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
      const name = await current(d); a.seen.push(name);
      if (name === 'Your adjustments') break;
      const next = d.getByRole('button', { name: /^Next$/ });
      await next.waitFor({ state: 'visible', timeout: 20000 });
      for (let t = 0; t < 120 && await next.isDisabled(); t++) await page.waitForTimeout(1000);
      const before = await d.innerText();
      await next.click();
      for (let t = 0; t < 120 && (await d.innerText()) === before; t++) await page.waitForTimeout(1000);
      await page.waitForTimeout(1500);
    }
    const pg = d.locator('[data-wizard-page="adjustments"]');
    if (await pg.count()) {
      await d.locator('[data-adj-add]').click();
      const row = d.locator('[data-adjustment-row]').first();
      await row.locator('[data-adj-field="name"]').fill('New branch network');
      a.rows = await d.locator('[data-adjustment-row]').count();
      a.hasHow = await row.locator('[data-adj-field="how"]').count();
      a.summary = await d.locator('[data-adj-summary]').count();
      await page.waitForTimeout(1500);
    }
  },
  async expect(page, a) {
    const c = checks(); const seen = a.seen || [];
    c.ok(await page.locator('[role=dialog]').count() > 0, 'Value dialog not open');
    c.ok(seen.includes('Your adjustments'), `step "Your adjustments" never reached; saw ${seen.join(' > ') || 'none'}`);
    c.ok(await page.locator('[data-wizard-page="adjustments"]').count() > 0, 'adjustments page not shown');
    c.ok(a.rows === 1, `expected one factor row after + Add a factor, got ${a.rows}`);
    c.ok(a.hasHow > 0, 'factor row has no "how" (amount or percent) choice');
    c.ok(await page.locator('[data-adjustment-row] [data-adj-field="name"]').first().inputValue().then((v) => v === 'New branch network').catch(() => false), 'typed factor name not kept');
    return c.failures;
  },
};
main(spec, import.meta.url);
