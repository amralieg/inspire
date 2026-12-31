// REQ-143 (Amr: "Genie progress overlay the page not push it to the side"): on the Build page the progress drawer overlays the page; opening it leaves the page box where it was. Needs a session with a Build page: --session <id>.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-143', title: 'Build progress drawer overlays the page, never pushes it', needs: ['session'],
  route: (a) => `/?session=${a.session}&page=implement`,
  async steps(page) { await page.getByRole('heading', { name: 'Build', exact: true }).waitFor({ timeout: 30000 }); },
  async expect(page) {
    const c = checks();
    const box = () => page.evaluate(() => { const r = document.querySelector('[data-implement-page]')?.getBoundingClientRect(); return r ? [Math.round(r.x), Math.round(r.width)] : null; });
    const card = page.locator('[data-progress-card]');
    if (!await card.first().isVisible().catch(() => false)) { c.ok(false, 'no progress card on the Build page'); return c.failures; }
    if (await card.getAttribute('data-progress-open') === 'true') await card.locator('[data-progress-show]').click();
    const closed = await box();
    await card.locator('[data-progress-show]').click();
    const dialog = page.locator('[data-progress-dock] [data-progress-panel] [role="dialog"]');
    c.ok(await dialog.isVisible({ timeout: 10000 }).catch(() => false), 'the progress drawer did not open');
    const open = await box();
    c.ok(JSON.stringify(closed) === JSON.stringify(open), `the page moved when the drawer opened: ${JSON.stringify(closed)} -> ${JSON.stringify(open)}`);
    await page.keyboard.press('Escape');
    c.ok(await dialog.isHidden({ timeout: 5000 }).catch(() => false), 'Escape did not close the drawer');
    return c.failures;
  },
};
main(spec, import.meta.url);
