// REQ-538: Use cases page, Help me choose: a wizard whose counter falls as business questions are answered, Done lists the picked rows under a banner, dismiss restores all.
// Usage: no args (--session <run id> optional). Opens the first run on the Runs list (or the named run) on #/review/<id>.
import { checks, main } from './rowwalk.mjs';
const ROWS = '[data-use-case-row]';
export const spec = {
  id: 'REQ-538', title: 'Help me choose: counter falls, Done lists the picked use cases, dismiss restores all', needs: [],
  route: () => '/',
  async steps(page, a) {
    let sid = a.session;
    if (!sid) {
      // The Start page's first [data-run] is the recorded demo row (data-run="demo"): skip it and prefer a finished run.
      const runs = page.locator('[data-run]:not([data-run="demo"])');
      await runs.first().waitFor({ state: 'visible', timeout: 90000 }).catch(() => {});
      const done = runs.filter({ hasText: 'Finished' });
      const pick = (await done.count()) ? done.first() : runs.first();
      sid = (await pick.count()) ? await pick.getAttribute('data-run') : null;
    }
    // A fresh scratch App has no run of its own: open the recorded demo run's review page, which renders the same Use cases list.
    this.sid = sid || 'demo:kinds-retail';
    await page.goto(`${page.url().split('#')[0]}#/${sid ? `review/${sid}` : 'demo/kinds-retail/review'}`, { waitUntil: 'domcontentloaded' });
    await page.locator(ROWS).first().waitFor({ state: 'visible', timeout: 90000 }).catch(() => {});
  },
  async expect(page) {
    const c = checks();
    if (!c.ok(this.sid, 'no run on the Runs list: nothing to open on the Use cases page')) return c.failures;
    const rows = page.locator(ROWS);
    const n = await rows.count();
    if (!c.ok(n > 1, `Use cases page lists ${n} rows, need 2 or more`)) return c.failures;
    const adv = page.getByRole('button', { name: /^Advanced/ });
    if (await adv.count() && (await adv.getAttribute('aria-expanded')) !== 'true') await adv.click();
    const btn = page.getByRole('button', { name: 'Help me choose' });
    if (!c.ok(await btn.count(), 'no Help me choose button on the Use cases page')) return c.failures;
    await btn.click();
    const dlg = page.getByRole('dialog', { name: 'Help me choose' });
    if (!await c.visible(dlg, 'Help me choose dialog did not open')) return c.failures;
    const count = () => dlg.locator('[data-help-count]').getAttribute('data-help-target').then(Number);
    const seen = [await count()];
    c.ok(seen[0] === n, `counter starts at ${seen[0]}, the list has ${n}`);
    for (let i = 0; i < 2; i++) {
      const opt = dlg.locator('[data-help-option]:not([disabled])');
      if (!(await opt.count())) break;
      // pick the enabled option that narrows the most (smallest count above 0)
      const counts = await opt.evaluateAll((l) => l.map((e) => Number(e.querySelector('span:last-child')?.textContent) || 0));
      let best = 0; counts.forEach((v, j) => { if (v > 0 && (counts[best] <= 0 || v < counts[best])) best = j; });
      await opt.nth(best).click();
      await page.waitForTimeout(800);
      seen.push(await count());
      const next = dlg.locator('[data-help-next]');
      if (await next.count()) await next.click();
      await page.waitForTimeout(400);
    }
    const k = seen[seen.length - 1];
    c.ok(seen.length >= 2 && k < seen[0], `counter did not fall: ${seen.join(' -> ')}`);
    this.trail = seen.join(' -> ');
    await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/REQ-538_wizard_${page.viewportSize().width}.png` }).catch(() => {});
    await dlg.locator('[data-help-done]').click();
    await page.locator('[data-help-banner]').waitFor({ state: 'visible', timeout: 15000 }).catch(() => c.failures.push('no banner after Done'));
    await page.waitForTimeout(500);
    c.ok(await rows.count() === k, `Done lists ${await rows.count()} rows, the counter said ${k}`);
    const arch = page.getByRole('button', { name: /Archived/ });
    c.ok(await arch.count() > 0, 'Archived (n) is not visible while the list is picked');
    await page.getByRole('button', { name: 'Show all use cases' }).click();
    await page.waitForTimeout(500);
    c.ok(await rows.count() === n, `after dismiss ${await rows.count()} rows, expected all ${n}`);
    c.ok(await page.locator('[data-help-banner]').count() === 0, 'banner still shown after dismiss');
    console.log(`REQ-538 counter ${this.trail}; rows ${n} -> ${k} -> ${n}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
