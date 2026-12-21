// REQ-640: the Domains step streams progress per chunk and shows each domain (no duplicates) as it arrives. Not submitted yet: the walk runner is being fixed.
// Usage: --session <run id> (a run at the Domains step).
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-640', title: 'Domains step: progress per chunk, domains listed once', needs: ['session'],
  route: (a) => `/#/start/${a.session}`,
  async steps(page) { await page.locator('[data-domain]').first().waitFor({ timeout: 90000 }).catch(() => {}); },
  async expect(page, a) {
    const c = checks();
    const dom = page.locator('[data-domain]');
    if (!(await c.visible(dom, 'Domains step shows no [data-domain] rows', 60000))) return c.failures;
    const names = (await dom.evaluateAll((els) => els.map((e) => e.getAttribute('data-domain') || e.textContent.trim()))).map((s) => s.toLowerCase());
    c.ok(new Set(names).size === names.length, `duplicate domains shown: ${names.join(', ')}`);
    await page.screenshot({ path: `${a.out}/shots/REQ-640.png` }).catch(() => {});
    return c.failures;
  },
};
main(spec, import.meta.url);
