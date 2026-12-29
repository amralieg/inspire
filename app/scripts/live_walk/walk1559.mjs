// REQ-1559 (option A of the value page, Amr 20 Dec): the value page shows the same icon set as the other pages and follows the app theme in light and dark; one screenshot per theme.
// Usage: --session <run id> --uc <use case title that has a saved value> [--out DIR]; screenshots go to DIR/shots/REQ-1559_<viewport>_<theme>.png.
import { checks, main } from './rowwalk.mjs';
import { spec as value } from './walk1540.mjs';
const toggle = (page, dark) => page.evaluate((on) => document.documentElement.classList.toggle('dark', on), dark);
const snap = (page) => page.evaluate(() => {
  const big = document.querySelector('[data-value-big-number]');
  const panel = big.closest('section,div:has([data-value-tile])') || big.parentElement;
  const icons = [...panel.querySelectorAll('svg')].filter((s) => /lucide/.test(s.getAttribute('class') || ''));
  return { tiles: panel.querySelectorAll('[data-value-tile]').length, icons: icons.length, color: getComputedStyle(big).color, background: getComputedStyle(document.body).backgroundColor };
});
export const spec = {
  id: 'REQ-1559', title: 'Value page: app icons and theme in light and dark', needs: ['session', 'uc'],
  route: value.route, steps: value.steps,
  async expect(page, a = {}) {
    const c = checks();
    const out = a.out || process.env.WALK_OUT || '.';
    if (!(await c.visible(page.locator('[data-value-big-number]'), 'value page shows no big number'))) return c.failures;
    const seen = {};
    for (const theme of ['light', 'dark']) {
      await toggle(page, theme === 'dark');
      await page.waitForTimeout(400);
      seen[theme] = await snap(page);
      await page.screenshot({ path: `${out}/shots/REQ-1559_${a.viewport || 'desktop'}_${theme}.png` }).catch((e) => c.ok(false, `${theme} screenshot: ${e.message.slice(0, 80)}`));
      c.ok(seen[theme].icons >= 1 + seen[theme].tiles, `${theme}: ${seen[theme].icons} app icons for the big number and ${seen[theme].tiles} tiles`);
    }
    c.ok(seen.light.color !== seen.dark.color, 'big number colour does not change between light and dark');
    c.ok(seen.light.background !== seen.dark.background, 'page background does not change between light and dark');
    return c.failures;
  },
};
main(spec, import.meta.url);
