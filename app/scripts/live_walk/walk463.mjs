// REQ-463: the use case page (wireframe): opening a use case on Review shows its detail page; prints the headings and the value box state.
import { checks, main } from './rowwalk.mjs';
import { assetsOf, DEMO } from './c104lib.mjs';
export const spec = {
  id: 'REQ-463', title: 'Use case page opens from a Review row with its sections', route: () => DEMO,
  async steps(page, a) {
    const row = page.locator('[data-use-case-row]').first();
    await row.waitFor({ timeout: 60000 });
    a.assets = await assetsOf(page);
    await row.locator('[data-row-name]').first().click();
    await page.waitForTimeout(2500);
    a.url = page.url().split('#')[1] || '';
    a.dialog = await page.locator('[data-use-case-row][data-open]').count();
    a.open = (await page.locator('[data-use-case-row][data-open]').first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 700);
    a.heads = await page.locator('h1,h2,h3,[role=dialog] [data-section],[data-uc-section]').evaluateAll((l) => l.map((x) => (x.innerText || '').trim().split('\n')[0].slice(0, 40)).filter(Boolean).slice(0, 30));
    a.text = (await page.locator('body').innerText()).length;
    console.log('STATE ' + JSON.stringify({ url: a.url, dialog: a.dialog, heads: a.heads.length, open: a.open }));
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.dialog === 1, `open rows=${a.dialog} (url ${a.url})`);
    c.ok((a.open || '').length > 150, `opened use case page text too short: ${(a.open || '').length}`);
        return c.failures;
  },
};
main(spec, import.meta.url);
