// REQ-350: no Agent entry in the top bar or the avatar menu, and a deep link to #/<page>/agent lands on Work. Also records /api/defaults (setup wizard skipped).
// Usage: no row args. Route #/home/agent is the deep link; the final address must not end in /agent and no [data-agent-page] may exist.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-350', title: 'No Agent entry in top bar or avatar menu; /agent deep link lands on Work', needs: [],
  removedDeepLink: true, // REQ-350 walks a link of a removed section on purpose: the app must land on Work, so walkRoutes.test.mjs does not require this hash to resolve
  route: () => '/#/home/agent',
  async steps(page) { await page.waitForTimeout(5000); },
  async expect(page) {
    const c = checks();
    const url = page.url();
    c.ok(!/\/agent\/?$/.test(url), `deep link stayed on the Agent section: ${url}`);
    c.ok(await page.locator('[data-agent-page]').count() === 0, 'Agent page is shown');
    c.ok(await page.locator('[data-rail], nav.side').count() === 0, 'side rail is shown');
    const top = (await page.locator('header, [role=banner], [data-mode]').allInnerTexts().catch(() => [])).join(' | ');
    c.ok(!/(^|[\s|])Agent([\s|]|$)/i.test(top), `top bar has an Agent entry: ${top.slice(0, 200)}`);
    const btn = page.locator('[data-avatar-menu] button, button[aria-label*="account" i], button[aria-label*="user" i], button[aria-label*="profile" i]').first();
    let items = [];
    if (await btn.count()) { await btn.click().catch(() => {}); await page.waitForTimeout(800); items = (await page.getByRole('menuitem').allInnerTexts().catch(() => [])).map((t) => t.trim()); await page.keyboard.press('Escape'); }
    else c.ok(false, 'avatar menu button not found');
    c.ok(items.length > 0, 'avatar menu has no items');
    c.ok(!items.some((t) => /^agent\b/i.test(t)), `avatar menu has an Agent entry: ${items.join(', ')}`);
    const d = await page.request.get(new URL('/api/defaults', page.url()).href);
    c.ok(d.status() === 200, `/api/defaults status ${d.status()}`);
    console.log(`info350 url=${url} top="${top.slice(0, 160)}" menu=[${items.join(', ')}] defaults=${d.status()}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
