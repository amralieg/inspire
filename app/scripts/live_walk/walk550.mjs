// REQ-550: the Value dialog "Over time and cost" (ramp) page has no huge void and keeps the footer in view; the REQ-544 steps are listed.
// Read only: opens the dialog on the first use case, walks Next to the ramp page, never presses Accept and save.
// Usage: --session <session id> [--uc <use case title>].
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
export const STEPS = ['Data', 'Kinds', 'Each kind', 'Value story', 'Terms and accept'];
export const spec = {
  id: 'REQ-550', title: 'Value dialog Over time and cost page: no void, footer in view, REQ-544 steps', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
    if (a.uc) await page.getByText(a.uc, { exact: true }).first().click();
    await page.locator('[data-use-case-row]').getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click();
    const d = page.locator('[role=dialog]'); await d.waitFor({ timeout: 20000 });
    // the Discover run already values every row, so Edit value opens the summary; Recalculate there opens the wizard (never Accept and save)
    const rc = d.getByRole('button', { name: /^Recalculate$/ });
    if (await rc.count()) { await rc.click(); await page.waitForTimeout(3000); }
    for (let i = 0; i < 14 && !(await d.locator('[data-wizard-page="economics:ramp"]').count()); i++) {
      await d.locator('[data-wizard-loading]').waitFor({ state: 'detached', timeout: 120000 }).catch(() => {});
      const next = d.getByRole('button', { name: /^Next$/ });
      if (!(await next.count())) break;
      for (let t = 0; t < 120 && await next.isDisabled(); t++) await page.waitForTimeout(1000);
      if (await next.isDisabled()) break;
      const before = await d.innerText();
      await next.click();
      for (let t = 0; t < 120 && (await d.innerText()) === before; t++) await page.waitForTimeout(1000);
      await page.waitForTimeout(1500);
    }
  },
  async expect(page) {
    const c = checks(); const d = page.locator('[role=dialog]');
    const pg = d.locator('[data-wizard-page="economics:ramp"]').first();
    if (!(await c.visible(pg, 'Over time and cost page never reached'))) return c.failures;
    const body = d.locator('[data-wizard-body]');
    const p = await pg.boundingBox(); const b = await body.boundingBox();
    c.ok(p.height > 120, `the page has no content (${p.height}px)`);
    const { sh, ch } = await body.evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight }));
    c.ok(ch - sh < 40 || sh > ch, `empty band below the content (body ${ch}px, content ${sh}px)`);
    const next = await d.getByRole('button', { name: 'Next', exact: true }).boundingBox();
    c.ok(next && next.y >= b.y + b.height - 1 && next.y + next.height <= page.viewportSize().height, 'footer not in view below the body');
    const steps = (await d.getByRole('list', { name: 'Steps' }).locator('li').allInnerTexts()).map((s) => s.replace(/^[\d✓]+\s*/, '').trim());
    c.ok(JSON.stringify(steps.filter((s) => STEPS.includes(s))) === JSON.stringify(STEPS), `steps missing or out of order: ${steps.join(' > ')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
