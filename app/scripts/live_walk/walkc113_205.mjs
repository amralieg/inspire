// REQ-205: the recorded demo replays on the installed App: open the demo from Previous runs, then visit Review, Build and Run, each rendering from the recording.
// Usage: walkc113_205.mjs <name>   (no extra args)
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-205', title: 'See Demo replays the recorded demo on every part of the App', needs: [],
  route: () => '/#/home',
  async steps(page) {
    const start = page.getByRole('button', { name: 'Get Started', exact: true });
    if (await start.count()) await start.first().click().catch(() => {});
    await page.waitForTimeout(2000);
  },
  async expect(page) {
    const c = checks();
    await c.visible(page.locator('[data-run="demo"]'), 'the demo row is not listed in Previous runs', 30000);
    await page.getByRole('button', { name: 'Open the demo', exact: true }).first().click().catch(() => c.ok(false, 'Open the demo button missing'));
    await c.visible(page.getByRole('region', { name: 'Demo' }), 'the demo bar did not appear', 30000);
    const list = page.getByRole('region', { name: 'Use case list' });
    const rows = list.locator('[data-use-case-row]');
    await c.visible(rows, 'Review: the demo use case list shows no rows', 60000);
    const n = await rows.count();
    c.ok(n > 0, 'Review: zero use cases');
    if (n) {
      await rows.first().locator('[data-row-name]').click().catch(() => c.ok(false, 'Review: row not clickable'));
      await c.visible(page.locator('[data-review-reader]'), 'Review: the reader did not open', 30000);
      await page.locator('[data-review-reader]').getByRole('button', { name: 'Close' }).first().click().catch(() => {});
    }
    const open = list.getByRole('button', { name: 'Open MVP' });
    if (await open.count()) {
      await open.first().click();
      await c.visible(page.locator('nav[aria-label="Use cases"] section button'), 'Build: the MVP use case rail is empty', 60000);
      await page.waitForTimeout(3000);
    } else c.ok(false, 'Build: no Open MVP button on the demo list');
    const body = (await page.locator('body').innerText()).slice(0, 4000);
    c.ok(!/Something went wrong|Failed to fetch|Unexpected error/i.test(body), 'an error screen shows');
    c.ok(await page.getByRole('region', { name: 'Demo' }).count() > 0, 'the demo bar is gone');
    console.log(`REQ-205 rows=${n} openMvp=${await open.count()}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
