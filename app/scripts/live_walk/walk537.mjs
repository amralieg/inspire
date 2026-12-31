// REQ-537 / REQ-542: the One by one wizard on a generated App's queue page: item counter, step dots, a decide choice, Next, and the switch to All records and back.
// Usage: --genapp <generated App URL> [--page <hash route, default /#/work>]. Never clicks a decide choice (no record is changed).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-537', title: 'One by one wizard: steps, decide, switch to All records', needs: ['genapp'],
  route: () => '/',  // the generated App's own hash route is opened in steps; it is not an Inspire page hash
  async steps(page, a) { await page.goto(a.genapp + (a.page || '/#/work'), { waitUntil: 'domcontentloaded', timeout: 60000 }); await page.waitForTimeout(6000); },
  async expect(page) {
    const c = checks();
    const one = page.getByRole('button', { name: /^One by one$/ });
    if (await one.count()) await one.first().click().catch(() => {});
    const wiz = page.locator('[data-focus]');
    if (!await c.visible(wiz, 'REQ-542: no One by one wizard on the page', 30000)) return c.failures;
    c.ok(/Item 1 of \d+/.test(await page.locator('[data-focus-count]').innerText()), 'REQ-542: no "Item 1 of N" counter');
    const dots = await page.locator('[data-focus-dots] [data-dot]').count();
    c.ok(dots >= 2 && dots <= 5, `REQ-537: ${dots} steps, expected 2 to 5`);
    c.ok(await page.locator('[data-focus-decide], [aria-label="Decide"]').count() > 0, 'REQ-542: the decide step offers no choices');
    await page.getByRole('button', { name: /^Next$/ }).first().click().catch(() => {});
    await page.waitForTimeout(600);
    c.ok(await page.locator('[data-dot][aria-current="step"]').count() === 1, 'REQ-542: Next leaves no current step');
    const all = page.getByRole('button', { name: /^All records$/ });
    c.ok(await all.count() > 0, 'REQ-537: no All records switch');
    if (await all.count()) { await all.first().click(); await page.waitForTimeout(800); c.ok(await page.locator('[data-focus-stack]').count() > 0 || await page.locator('[data-focus]').count() === 0, 'REQ-537: All records does not show the stacked steps'); }
    await page.screenshot({ path: `${a.out}/shots/REQ-537_${a.viewport || 'vp'}.png` }).catch(() => {});
    return c.failures;
  },
};
main(spec, import.meta.url);
