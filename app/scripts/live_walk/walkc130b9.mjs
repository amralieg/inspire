// c130b9 batch walk: REQ-1543 (run name heading on Monitor), REQ-1546 (no More menu), REQ-1544 (Strategy Docs), REQ-1550 (tabs beside the run name),
// REQ-1551 (Value Map tab). Usage: --session <run id>. Each failure line starts with its REQ id; a REQ with no failure line passes.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'c130b9', title: 'Monitor and Review layout rows', needs: ['session'],
  route: (a) => `/#/monitor/${a.session}`,
  async steps(page) { await page.waitForTimeout(5000); },
  async expect(page, a) {
    const c = checks();
    const shot = async (id) => { await page.screenshot({ path: `${a.out}/shots/${id}_${page.viewportSize().width}.png` }).catch(() => {}); };
    c.ok(await page.locator('[data-monitor-hero]').first().isVisible().catch(() => false), 'REQ-1543 monitor hero not visible');
    const h1 = page.locator('h1').first();
    const top = await h1.boundingBox().catch(() => null);
    c.ok(top && top.y < 300 && (await h1.innerText()).trim().length > 0, 'REQ-1543 run name is not a visible heading near the top');
    await shot('REQ-1543');
    c.ok(await page.getByRole('button', { name: /^More$/ }).count() === 0, 'REQ-1546 a More menu is still there');
    for (const n of ['Run log', 'Stage durations']) c.ok(await page.getByRole('button', { name: n, exact: true }).isVisible().catch(() => false), `REQ-1546 ${n} is not a visible button`);
    await shot('REQ-1546');
    c.ok(await page.getByText(/generate docs/i).count() === 0, 'REQ-1544 text says Generate docs on the monitor page');
    await page.goto(page.url().replace(/#\/monitor\/.*/, `#/review/${a.session}`), { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(6000);
    const header = page.locator('[data-run-box]');
    const tabs = header.locator('nav[aria-label="Results sections"] [data-results-nav-item]');
    c.ok(await tabs.count() >= 2, 'REQ-1550 the Use Cases and Overview tabs are not in the run header');
    const name = await header.getByRole('heading', { level: 2 }).boundingBox().catch(() => null);
    const t0 = await tabs.first().boundingBox().catch(() => null);
    c.ok(name && t0 && Math.abs((name.y + name.height / 2) - (t0.y + t0.height / 2)) < 40, 'REQ-1550 tabs are not on the same row as the run name');
    await shot('REQ-1550');
    c.ok(await page.getByRole('button', { name: /generate docs/i }).count() === 0, 'REQ-1544 a button says Generate docs on the review page');
    c.ok(await page.getByRole('button', { name: /Strategy Docs/ }).count() > 0, 'REQ-1544 no Strategy Docs button on the review page');
    await shot('REQ-1544');
    await page.locator('nav[aria-label="Results sections"] [data-results-nav-item="overview"]').click().catch(() => {});
    await page.waitForTimeout(1500);
    c.ok(await page.locator('[data-value-map]').count() === 0, 'REQ-1551 Overview still shows the value map');
    await page.locator('nav[aria-label="Results sections"] [data-results-nav-item="valuemap"]').click().catch(() => {});
    c.ok(await page.locator('[data-value-map]').first().isVisible().catch(() => false), 'REQ-1551 Value Map tab does not show the chart');
    await shot('REQ-1551');
    return c.failures;
  },
};
main(spec, import.meta.url);
