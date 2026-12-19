// REQ-538: Help me choose on the use cases page. Usage: --session <ready run id> [--expect-total N: the same count from SQL]
// Walk: open Review, press "Help me choose", answer each business question and see the counter fall, press Done, see the picked banner, Start over, Show all use cases.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-538', title: 'Help me choose wizard narrows the use cases, shows the list, dismiss and start over', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page, a) {
    const btn = page.getByRole('button', { name: /Help me choose/ }).first();
    if (!(await btn.isVisible().catch(() => false))) await page.getByRole('tab', { name: /Use cases/i }).first().click({ timeout: 20000 }).catch(() => {});
    await btn.waitFor({ state: 'visible', timeout: 30000 });
    await btn.click();
    await page.locator('[data-help-body]').waitFor({ state: 'visible', timeout: 15000 });
    const num = async () => Number(await page.locator('[data-help-count]').first().getAttribute('data-help-target'));
    const seen = [await num()];
    for (let i = 0; i < 6; i++) {
      const opt = page.locator('[data-help-option]:not([disabled])').first();
      if (!(await opt.count())) break;
      await opt.click();
      await page.waitForTimeout(700);
      seen.push(await num());
      const next = page.locator('[data-help-next]');
      if (!(await next.count()) || !(await next.isEnabled().catch(() => false))) break;
      await next.click();
      await page.waitForTimeout(500);
    }
    a.seen = seen;
    a.trail = await page.locator('[data-help-trail]').first().textContent().catch(() => '');
    await page.screenshot({ path: `${a.out}/shots/REQ-538_wizard_${a.vpName || 'vp'}.png` }).catch(() => {});
    await page.locator('[data-help-done]').click();
    await page.locator('[data-help-banner]').waitFor({ state: 'visible', timeout: 15000 });
    a.banner = (await page.locator('[data-help-banner]').textContent()) || '';
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.seen && a.seen.length >= 2, 'wizard showed no question to answer');
    if (a.seen && a.seen.length >= 2) c.ok(a.seen[a.seen.length - 1] < a.seen[0], `counter did not fall: ${a.seen.join(' -> ')}`);
    const m = /Picked for you: (\d+) of (\d+)/.exec(a.banner || '');
    c.ok(!!m, `no picked banner: ${a.banner}`);
    if (m) {
      c.ok(Number(m[1]) === a.seen[a.seen.length - 1], `banner picked ${m[1]} != last counter ${a.seen[a.seen.length - 1]}`);
      c.ok(Number(m[2]) === a.seen[0], `banner total ${m[2]} != wizard total ${a.seen[0]}`);
      if (a['expect-total']) c.ok(Number(m[2]) === Number(a['expect-total']), `page total ${m[2]} != SQL total ${a['expect-total']}`);
    }
    await page.getByRole('button', { name: 'Start over' }).click();
    c.ok(await page.locator('[data-help-body]').isVisible().catch(() => false), 'Start over did not reopen the wizard');
    await page.getByRole('button', { name: /^Close|Cancel/ }).first().click().catch(() => page.keyboard.press('Escape'));
    await page.getByRole('button', { name: 'Show all use cases' }).click({ timeout: 10000 }).catch(() => {});
    c.ok(!(await page.locator('[data-help-banner]').isVisible().catch(() => false)), 'Show all use cases left the banner');
    console.log(`REQ-538 counter ${a.seen?.join(' -> ')}; ${a.banner}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
