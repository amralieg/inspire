// REQ-392: the built App's top bar and avatar menu show no Agent entry in any experience; a deep link to #/<page>/agent lands on Work.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-392', title: 'No Agent entry in the built App navigation', needs: [],
  route: () => '/',
  async steps(page) { await page.waitForSelector('header.top [data-avatar-menu] button', { timeout: 30000 }); },
  async expect(page) {
    const c = checks();
    c.ok((await page.locator('[data-rail], nav.side, [data-agent-page]').count()) === 0, 'a rail or an Agent page is on screen');
    const bar = (await page.locator('header.top').innerText()).trim();
    c.ok(bar.length > 0, 'the top bar is empty');
    await page.locator('[data-avatar-menu] button').first().click();
    await c.visible(page.getByRole('menu'), 'the avatar menu did not open');
    const items = (await page.getByRole('menu').getByRole('menuitem').allInnerTexts()).map((t) => t.trim());
    c.ok(items.length > 0, 'the avatar menu has no entries');
    c.ok(![bar, ...items].some((t) => /\bagent\b/i.test(t)), `an Agent entry shows: ${items.join(', ')}`);
    await page.keyboard.press('Escape');
    const url = new URL(page.url());
    await page.goto(`${url.origin}${url.pathname}#/${(url.hash.split('/')[1] || '')}/agent`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(1500);
    c.ok(!/\/agent\b/.test(new URL(page.url()).hash), `the deep link stays on the Agent page: ${new URL(page.url()).hash}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
