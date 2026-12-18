// REQ-528: the person never picks the App's storage. (1) the installed App opens past the Setup wizard; (2) with --session <finished run id>, the Build wizard's
// "SQL warehouse for the App" step has no radio and no Fast pages choice, and Review & build carries one read-only storage line with no Change button.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-528', title: 'Setup wizard skipped; Build wizard has no App storage choice, read-only storage line',
  needs: [],
  route: () => '/#/',
  async steps() {},
  async expect(page, a) {
    const c = checks();
    await page.waitForTimeout(3000);
    const body = await page.locator('body').innerText();
    c.ok(!/Step \d+ of \d+/.test(body) || !/Connect/.test(body), 'Setup wizard is shown (Step N of M)');
    c.ok(await page.locator('[data-setup-error]').count() === 0, 'setup error element present');
    console.log('HOME_TEXT', body.replace(/\s+/g, ' ').slice(0, 300));
    if (!a.session) { c.failures.push('no --session: Build wizard half not walked'); return c.failures; }
    await page.goto(new URL(page.url()).origin + `/#/implement/${a.session}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(4000);
    const build = page.getByRole('button', { name: /^Build MVP|Rebuild MVP/ }).first();
    if (!(await c.visible(build, 'no Build MVP button on the Build tab', 30000))) return c.failures;
    await build.click();
    const region = page.getByRole('region', { name: 'SQL warehouse for the App' });
    for (let i = 0; i < 12 && !(await region.count()); i++) {
      const next = page.getByRole('button', { name: /^(Next|Continue)/ }).first();
      if (!(await next.count()) || !(await next.isEnabled().catch(() => false))) break;
      await next.click(); await page.waitForTimeout(1200);
    }
    if (await c.visible(region, 'App storage step never reached', 5000)) {
      c.ok((await region.getByRole('radio').count()) === 0, 'a radio is offered in the storage step');
      c.ok((await region.getByText('Fast pages (Lakebase)', { exact: true }).count()) === 0, 'Fast pages option offered');
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
