// walkgenapp R02 (REQ-445): in the generated App every record card shows its decision (Mark done, Not an issue, Snooze for later, Assign to someone) at every step.
// Run with --app set to the GENERATED App URL (WALK_APP). Optional --entry <assets/index-HASH.js> to compare the served entry asset. Prints the served entry script.
import { checks, main } from './rowwalk.mjs';
export const DECISIONS = ['Mark done', 'Not an issue', 'Snooze for later', 'Assign to someone'];
export const spec = {
  id: 'GENAPP-R02', title: 'Generated App record cards show their decision', needs: [],
  route: () => '/',
  async steps(page) { await page.waitForTimeout(5000); },
  async expect(page, a) {
    const c = checks();
    const srcs = await page.evaluate(() => [...document.scripts].map((s) => s.src).filter(Boolean));
    console.log('served scripts', JSON.stringify(srcs));
    c.ok(srcs.some((s) => /\/assets\/[^/]+\.js$/.test(s)), 'no built asset script is served');
    if (a.entry) c.ok(srcs.some((s) => s.endsWith(a.entry)), `served entry asset is not ${a.entry}`);
    const btn = (n) => page.getByRole('button', { name: n, exact: true });
    // the generated App lands on Genie (REQ-506): switch to Screen, then pick "Work the list" when the mission card is shown
    const screen = page.locator('[data-mode="screen"]');
    if (await screen.count() && (await screen.first().getAttribute('aria-pressed')) !== 'true') { await screen.first().click(); await page.waitForTimeout(1500); }
    const work = page.locator('[data-welcome-choice="screen"]');
    if (await work.count()) { await work.first().click(); await page.waitForTimeout(1500); }
    // the card may start behind a "One by one" toggle; open it when present
    const one = btn('One by one');
    if (await one.count() && (await one.first().getAttribute('aria-pressed')) !== 'true') await one.first().click();
    await c.visible(page.locator('[data-focus-item]'), 'no record card ([data-focus-item]) is shown');
    for (let step = 0; step < 6; step++) {
      for (const n of DECISIONS) c.ok(await btn(n).first().isVisible().catch(() => false), `${n} is not visible on card step ${step + 1}`);
      const next = btn('Next');
      if (!(await next.count()) || !(await next.first().isEnabled())) break;
      await next.first().click();
      await page.waitForTimeout(500);
    }
    const body = await page.locator('body').innerText();
    c.ok(!/(Traceback|Something went wrong|Internal Server Error|NaN|\[object Object\])/.test(body), 'an error or NaN text is on the page');
    c.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1), 'sideways scroll');
    return c.failures;
  },
};
main(spec, import.meta.url);
