// REQ-393: the App has no Agent entry in its menus and a deep link to #/<page>/agent lands on Work (never an Agent page).
// Usage: no required args. Prints the served asset names so the build can be compared; nav = every visible nav/menu control.
import { checks, main } from './rowwalk.mjs';
const AGENT = /\bagent\b/i;
export const spec = {
  id: 'REQ-393', title: 'No Agent menu entry; #/<page>/agent lands on Work', needs: [],
  route: () => '/#/home',
  async steps(page) { await page.waitForTimeout(4000); },
  async expect(page) {
    const c = checks();
    const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => e.src || e.href).filter((u) => /assets\//.test(u)).map((u) => u.split('/').pop()));
    console.log('SERVED_ASSETS', assets.join(','));
    c.ok(assets.length > 0, 'no served assets found');
    const navText = async () => (await page.locator('nav a:visible, nav button:visible, header a:visible, header button:visible, [role=menuitem]:visible, [role=tab]:visible, aside a:visible, aside button:visible').allInnerTexts()).map((t) => t.trim().replace(/\s+/g, ' ')).filter(Boolean);
    let words = await navText();
    const avatar = page.locator('[data-avatar-menu] button').first();
    if (await avatar.count()) { await avatar.click().catch(() => {}); await page.waitForTimeout(800); words = words.concat(await navText()); await page.keyboard.press('Escape'); }
    console.log('NAV_WORDS', JSON.stringify(words));
    c.ok(words.length > 0, 'no navigation controls found, nothing was checked');
    c.ok(!words.some((w) => AGENT.test(w)), `a menu entry mentions Agent: ${words.filter((w) => AGENT.test(w)).join(' | ')}`);
    c.ok(await page.locator('[data-agent-page], [data-rail], nav.side').count() === 0, 'an Agent page or side rail is present');
    const hash0 = await page.evaluate(() => location.hash);
    const base = hash0.split('/').slice(0, 2).join('/') || '#/home';
    await page.goto(new URL(page.url()).origin + '/' + base + '/agent', { waitUntil: 'domcontentloaded' }).catch(() => {});
    await page.evaluate((h) => { location.hash = h; }, `${base}/agent`);
    await page.waitForTimeout(3000);
    const landed = await page.evaluate(() => location.hash);
    console.log('DEEPLINK', `${base}/agent ->`, landed);
    c.ok(!/\/agent$/.test(landed), `deep link stayed on ${landed}`);
    c.ok(await page.locator('[data-agent-page]').count() === 0, 'deep link shows an Agent page');
    return c.failures;
  },
};
main(spec, import.meta.url);
