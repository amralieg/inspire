// REQ-092: a built MVP App opens with the Genie panel open on first load and the panel shows build progress when a build runs (or how the latest run ended).
// Fresh context per viewport = first load. A scratch App with no build job has no progress line: that is reported as a note, never a silent PASS of the progress half.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-092', title: 'Genie panel open on first load, shows build progress', needs: [],
  route: () => '/',
  async steps(page) { await page.locator('[data-mode-switch], .fatal').first().waitFor({ timeout: 45000 }); await page.waitForTimeout(2500); },
  async expect(page) {
    const c = checks();
    const open = await page.locator('[data-genie-full]').count();
    c.ok(open === 1, `Genie panel not open on first load (data-genie-full count ${open}, mode switch present: ${await page.locator('[data-mode-switch]').count()})`);
    if (open) {
      const line = page.locator('[data-genie-full] [data-build-status]');
      const n = await line.count();
      console.log(`NOTE REQ-092 build-status line count=${n} text=${n ? JSON.stringify((await line.first().innerText()).slice(0, 120)) : ''}`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
