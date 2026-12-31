// REQ-1188 (WALK-ONLY): every Review tab of a built App fits both screens (1440x900 and 1280x800): no horizontal overflow, no clipped tab panel.
// Usage: --session <run id> (a run whose MVP App is published). Fails when the page has no tabs, a tab does not open, or a panel is wider than the window.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-1188', title: 'Review tabs fit the window at 1440x900 and 1280x800', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    await page.getByRole('tab').first().waitFor({ state: 'visible', timeout: 60000 });
    const n = await page.getByRole('tab').count();
    const seen = [];
    for (let i = 0; i < n; i++) {
      const tab = page.getByRole('tab').nth(i);
      const name = (await tab.innerText().catch(() => '')).trim();
      if (!(await tab.isVisible().catch(() => false))) continue;
      await tab.click({ timeout: 30000 }); await page.waitForTimeout(1500);
      const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth, clipped: [...document.querySelectorAll('[role=tabpanel]')].filter((p) => p.offsetParent && p.getBoundingClientRect().right > window.innerWidth + 1).length }));
      seen.push({ name, ...m });
    }
    globalThis.__w1188 = seen;
  },
  async expect(page, a) {
    const c = checks(); const seen = globalThis.__w1188 || [];
    c.ok(seen.length > 0, 'the Review page shows no tab to walk');
    for (const t of seen) {
      c.ok(t.sw <= t.iw + 1, `tab "${t.name}" scrolls sideways: page ${t.sw}px wide in a ${t.iw}px window`);
      c.ok(!t.clipped, `tab "${t.name}" has a panel running past the right edge`);
    }
    console.log(`W1188 tabs=${seen.length} viewport=${page.viewportSize()?.width}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
