// REQ-189-VIBE-APP: after a vibe is added and the use case rebuilt, the built App shows the asked word in its title. Run after the rebuild ends (never presses Rebuild).
// Usage: --app-url URL --session <run id> [--uc <use case id>] [--vibe-word QUOKKA] --vp desktop|laptop
import { checks, main, buildRoute } from './rowwalk.mjs';
export const WORD = 'QUOKKA';
export const wordOf = (a) => String(a['vibe-word'] || WORD);
export const spec = {
  id: 'REQ-189-VIBE-APP', title: 'Vibe: the rebuilt App shows the asked title word', needs: ['session'],
  route: buildRoute,
  async steps(page) {
    const link = page.locator('[data-asset-tile="app"] a[href]').first();
    await link.waitFor({ timeout: 30000 });
    await page.goto(await link.getAttribute('href'), { waitUntil: 'domcontentloaded', timeout: 90000 });
    await page.waitForTimeout(Number(process.env.WALK_APP_MS) || 8000);
  },
  async expect(page, a) {
    const c = checks(); const word = wordOf(a);
    const h = page.locator('h1, h2, [data-app-title], header');
    if (!(await c.visible(h, 'the built App shows no title'))) return c.failures;
    const shown = [await page.title(), ...(await h.allInnerTexts())].join(' ');
    c.ok(shown.toLowerCase().includes(word.toLowerCase()), `the App title does not show the vibe word ${word}: ${shown.slice(0, 120)}`);
    c.ok(await page.locator('[role=alert]').count() === 0, 'the App shows an error alert');
    return c.failures;
  },
};
main(spec, import.meta.url);
