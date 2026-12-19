// REQ-560: the demo is fresh and looks like the real App. Open the demo from the start page: the demo bar names the build it was recorded on and says it is read-only,
// the page behind it shows use cases with values (not an empty shell), and an MVP App can be opened from a use case.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-560-DEMO', title: 'Open the demo: recorded build shown, read-only note, use cases with content',
  route: () => '/',
  async steps(page) {
    const demo = page.getByRole('button', { name: 'Open the demo', exact: true });
    const landing = page.locator('[data-landing-actions]');
    await landing.or(demo).first().waitFor({ timeout: 120000 });
    if (await landing.count()) {
      await page.getByRole('button', { name: 'Get Started', exact: true }).first().click();
      await demo.first().waitFor({ timeout: 120000 });
    }
    await demo.first().click();
    await page.getByRole('region', { name: 'Demo' }).waitFor({ timeout: 60000 });
    await page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => null);
    // the lazy page shows "Opening the page..." until its chunk loads: wait for it to go, then for content to settle
    await page.getByText('Opening the page', { exact: false }).waitFor({ state: 'hidden', timeout: 60000 }).catch(() => null);
    await page.waitForTimeout(3000);
  },
  async expect(page) {
    const c = checks();
    const bar = page.getByRole('region', { name: 'Demo' });
    if (!(await c.visible(bar, 'demo bar not shown after Open the demo'))) return c.failures;
    const text = await bar.innerText();
    c.ok(/Demo\s+\S+/.test(text), `demo bar names no recorded build: ${text.slice(0, 80)}`);
    c.ok(/read-only/i.test(text), 'demo bar lacks the read-only note');
    const body = (await page.locator('body').innerText()).trim();
    c.ok(body.length > 400, `demo page nearly empty (${body.length} chars)`);
    c.ok(/use case/i.test(body), 'no use cases mentioned on the demo page');
    c.ok(/\$\s?\d|\d+\s?%/.test(body), 'no values (money or percent) on the demo page');
    return c.failures;
  },
};
main(spec, import.meta.url);
