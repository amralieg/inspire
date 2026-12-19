// REQ-538: the Use cases page "Help me choose" wizard: the counter falls as the person answers, Done shows the picked list with a banner, Start over reopens, Show all use cases brings every use case back.
// Usage: --session <discovery session id with at least 2 built use cases>. Route is the Review page of that session.
import { checks, main } from './rowwalk.mjs';
const num = (s) => Number(String(s || '').replace(/[^\d]/g, ''));
export const spec = {
  id: 'REQ-538', title: 'Help me choose wizard narrows the use cases and shows the picked list', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) { await page.waitForTimeout(3000); },
  async expect(page, a) {
    const c = checks();
    const btn = page.getByRole('button', { name: /Help me choose/ });
    if (!await c.visible(btn, 'REQ-538: the Use cases page has no Help me choose button', 30000)) return c.failures;
    c.ok(await btn.first().isEnabled(), 'REQ-538: Help me choose is disabled (fewer than 2 built use cases)');
    await btn.first().click();
    const dlg = page.getByRole('dialog', { name: /Help me choose/ });
    if (!await c.visible(dlg, 'REQ-538: the Help me choose dialog does not open')) return c.failures;
    const count = dlg.locator('[data-help-count]');
    const total = num(await count.first().getAttribute('data-target') ?? await count.first().getAttribute('data-help-target'));
    a.total = total;
    c.ok(total >= 2, `REQ-538: the counter starts at ${total}, not the use case count`);
    // Answer the first step with its first enabled option: the counter must fall (or stay when the option holds everything), the trail names the answer.
    const opts = dlg.locator('[data-help-option]:not([disabled])');
    const n = await opts.count();
    c.ok(n > 0, 'REQ-538: the first question has no option to pick');
    let fell = false, left = total;
    for (let i = 0; i < n && !fell; i++) {
      await opts.nth(i).click();
      await page.waitForTimeout(1200);
      left = num(await count.first().getAttribute('data-help-target'));
      if (left < total) fell = true; else await opts.nth(i).click().catch(() => {});
    }
    c.ok(fell, `REQ-538: no option of the first question lowered the counter below ${total}`);
    const trail = (await dlg.locator('[data-help-trail]').innerText().catch(() => '')).trim();
    c.ok(trail.includes('→'), `REQ-538: the trail does not show the narrowing (${trail.slice(0, 80)})`);
    a.left = left;
    await dlg.locator('[data-help-done]').click();
    const banner = page.locator('[data-help-banner]');
    if (await c.visible(banner, 'REQ-538: no Picked for you banner after Done')) {
      const t = await banner.innerText();
      const m = /Picked for you:\s*(\d+)\s*of\s*(\d+)/.exec(t);
      c.ok(!!m && Number(m[1]) === left && Number(m[2]) === total, `REQ-538: banner "${t.slice(0, 60)}" does not match the wizard (${left} of ${total})`);
      await banner.getByRole('button', { name: /Start over/ }).click();
      c.ok(await dlg.isVisible().catch(() => false) || await page.getByRole('dialog', { name: /Help me choose/ }).first().isVisible().catch(() => false), 'REQ-538: Start over does not reopen the wizard');
      await page.keyboard.press('Escape'); await page.waitForTimeout(500);
      await page.screenshot({ path: `${a.out}/shots/REQ-538_picked_${a.viewport || 'vp'}.png` }).catch(() => {});
      const all = page.locator('[data-help-banner]').getByRole('button', { name: /Show all use cases/ });
      if (await all.count()) { await all.click(); await page.waitForTimeout(800); c.ok(await banner.count() === 0, 'REQ-538: Show all use cases leaves the banner'); }
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
