// REQ-1536: the theme toggle flips <html> (dark class) and the page background, and the choice survives a reload.
// Usage: no row args; opens the Start page. One screenshot per viewport: shots/REQ-1536_<viewport>.png.
import { checks, main } from './rowwalk.mjs';
const read = (page) => page.evaluate(() => ({ dark: document.documentElement.classList.contains('dark'), bg: getComputedStyle(document.body).backgroundColor }));
const notes = () => (globalThis.__req1536 ||= {});
export const spec = {
  id: 'REQ-1536', title: 'Theme toggle flips the page between light and dark and keeps the choice on reload', needs: [],
  route: () => '/#/start',
  async steps(page) {
    const n = notes(); Object.keys(n).forEach((k) => delete n[k]);
    const btn = () => page.getByRole('button', { name: /^Switch to (dark|light) mode$/ }).first();
    await btn().waitFor({ timeout: 60000 });
    n.before = await read(page);
    await btn().click(); await page.waitForTimeout(600);
    n.after = await read(page);
    await page.reload(); await btn().waitFor({ timeout: 60000 }); await page.waitForTimeout(600);
    n.reloaded = await read(page);
    await btn().click(); await page.waitForTimeout(600);
    n.back = await read(page);
  },
  async expect() {
    const c = checks(); const n = notes();
    c.ok(n.after && n.after.dark !== n.before.dark, `click did not flip <html>.dark: ${JSON.stringify(n)}`);
    c.ok(n.after && n.after.bg !== n.before.bg, `click did not change the background: ${n.before && n.before.bg} -> ${n.after && n.after.bg}`);
    c.ok(n.reloaded && n.reloaded.dark === n.after.dark && n.reloaded.bg === n.after.bg, `reload lost the choice: ${JSON.stringify(n.reloaded)}`);
    c.ok(n.back && n.back.dark === n.before.dark && n.back.bg === n.before.bg, `second click did not restore: ${JSON.stringify(n.back)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
