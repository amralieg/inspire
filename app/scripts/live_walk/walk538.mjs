// REQ-538: Help me choose on the Review list. Click the button, answer the first question (the counter falls), Done shows the picked banner and a shorter list, Start over reopens the wizard, Show all use cases restores the full list.
// Usage: --session <finished run id>.
import { checks, main } from './rowwalk.mjs';
const countOf = async (page) => +((await page.locator('[data-help-count]').first().textContent().catch(() => '')) || '').replace(/\D/g, '') || 0;
export const spec = {
  id: 'REQ-538', title: 'Help me choose: wizard narrows use cases, picked banner, start over, show all', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.getByRole('button', { name: /Help me choose/ }).first().waitFor({ state: 'visible', timeout: 60000 }); },
  async expect(page) {
    const c = checks();
    const btn = page.getByRole('button', { name: /Help me choose/ }).first();
    if (!(await c.visible(btn, 'Help me choose button not shown'))) return c.failures;
    await btn.click();
    if (!(await c.visible(page.locator('[data-help-body]'), 'wizard dialog did not open'))) return c.failures;
    const total = +(/of (\d+) use cases left/.exec(await page.locator('[data-help-body]').textContent())?.[1] || 0);
    c.ok(total >= 2, `total use cases ${total}`);
    const before = await countOf(page);
    const opts = page.locator('[data-help-option]:not([disabled])');
    const n = await opts.count();
    c.ok(n > 0, 'no enabled option in the first question');
    let after = before;
    if (n) { await opts.first().click(); await page.waitForTimeout(1500); after = await countOf(page); c.ok(after <= before, `counter rose ${before} -> ${after}`); }
    await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/shots/REQ-538_wizard_${page.viewportSize().width}.png` }).catch(() => {});
    const next = page.locator('[data-help-next]');
    if (await next.count() && await next.isEnabled()) { await next.click(); await page.waitForTimeout(800); }
    await page.locator('[data-help-done]').click({ timeout: 10000 }).catch((e) => c.ok(false, `Done not clickable: ${e.message.split('\n')[0]}`));
    if (!(await c.visible(page.locator('[data-help-banner]'), 'picked banner not shown after Done'))) return c.failures;
    const bt = await page.locator('[data-help-banner]').textContent();
    c.ok(/Picked for you: \d+ of \d+/.test(bt), `banner text: ${bt.slice(0, 80)}`);
    await page.getByRole('button', { name: /^Start over$/ }).click().catch((e) => c.ok(false, `Start over: ${e.message.split('\n')[0]}`));
    c.ok(await page.locator('[data-help-body]').first().isVisible().catch(() => false), 'Start over did not reopen the wizard');
    await page.getByRole('button', { name: /^Close|Cancel/i }).first().click().catch(() => page.keyboard.press('Escape'));
    await page.waitForTimeout(500);
    await page.getByRole('button', { name: /Show all use cases/ }).click().catch((e) => c.ok(false, `Show all: ${e.message.split('\n')[0]}`));
    await page.waitForTimeout(800);
    c.ok((await page.locator('[data-help-banner]').count()) === 0, 'banner still shown after Show all use cases');
    return c.failures;
  },
};
main(spec, import.meta.url);
