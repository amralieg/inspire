// REQ-553: the header says whether the App's AI calls are going through ("AI: ready" | "AI: working" | "AI: unavailable"). Walk: click Get Started on the landing page (it has no app header), the header badge is visible and states one of the three.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-553', title: 'Header AI status is visible', needs: [],
  route: () => '/#/choose',
  async steps(page) { await page.waitForTimeout(3000); const go = page.getByRole('button', { name: /Get Started/i }); if (await go.count()) await go.first().click(); await page.waitForTimeout(4000); },
  async expect(page) {
    const c = checks();
    const badge = page.locator('header [data-ai-status]');
    if (await c.visible(badge, 'REQ-553: the header has no AI status badge')) {
      const text = ((await badge.first().innerText()) || '').trim();
      c.ok(/^AI: (ready|working|unavailable)$/.test(text), `REQ-553: the badge reads "${text}"`);
      c.ok(['ready', 'working', 'unavailable'].includes(await badge.first().getAttribute('data-ai-status')), 'REQ-553: data-ai-status is not one of the three states');
      console.log(`REQ-553 badge text="${text}"`);
    }
    const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.getAttribute('src') || e.getAttribute('href')).filter((u) => /assets\//.test(u || '')));
    console.log(`REQ-553 served assets ${assets.join(' ')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
