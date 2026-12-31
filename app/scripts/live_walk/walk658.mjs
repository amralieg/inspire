// REQ-658: Use cases tab (Review) in the demo: no sort tiles above the rows, primary filters inline, the rest under Advanced, sortable column headers carry a sort marker.
// Also prints the served asset names (ASSETS) so the walker can compare them with the installed bundle.
import { checks, main } from './rowwalk.mjs';
const ADVANCED = ['Technique', 'Kind', 'Quality', 'Databricks AI instruction', 'MVP', 'Value'];
export const spec = {
  id: 'REQ-658', title: 'Use cases tab: no sort tiles, inline primary filters, Advanced, sort markers', needs: [],
  route: () => '/#/home',
  async steps(page) {
    await page.getByRole('button', { name: /Get Started/ }).first().click({ timeout: 30000 });
    await page.waitForTimeout(4000);
    console.log('CHOOSE_BODY', JSON.stringify((await page.locator('body').innerText()).slice(0, 600)));
    await page.getByRole('button', { name: /Open the demo/ }).first().click({ timeout: 20000 });
    await page.waitForTimeout(3000);
    await page.goto(page.url().split('#')[0] + '#/results', { waitUntil: 'domcontentloaded' }).catch(() => {});
    await page.locator('[data-use-case-row]').first().waitFor({ timeout: 60000 });
    console.log('ASSETS', JSON.stringify(await page.evaluate(() => [...document.querySelectorAll('script[src],link[href]')].map((e) => (e.src || e.href).split('/').pop()).filter((n) => /\.(js|css)$/.test(n)))));
  },
  async expect(page) {
    const c = checks();
    const top = (await page.locator('[data-use-case-row]').first().boundingBox()).y;
    c.ok(await page.getByRole('radiogroup', { name: 'Sort' }).count() === 0, 'a Sort radiogroup still shows');
    const boxes = await page.evaluate((t) => [...document.querySelectorAll('[role="radio"], [data-sort-tile], [data-sort]')].filter((e) => e.offsetParent && e.getBoundingClientRect().bottom <= t).map((e) => e.textContent.trim().slice(0, 30)), top);
    c.ok(!boxes.length, `sort tiles above the rows: ${boxes.join(',')}`);
    const stats = await page.locator('[data-stat]').evaluateAll((els, t) => els.filter((e) => e.offsetParent && e.getBoundingClientRect().bottom <= t).length, top);
    c.ok(stats >= 1, 'no primary filter pill above the rows');
    const vis = (name) => page.getByRole('combobox', { name, exact: true }).evaluateAll((els) => els.filter((e) => e.offsetParent && e.getBoundingClientRect().height > 0).length);
    for (const n of ADVANCED) c.ok(await vis(n) === 0, `${n} shows before Advanced is opened`);
    c.ok(await page.getByRole('button', { name: /^More filters/ }).count() === 0, 'a More filters button remains');
    const adv = page.getByRole('button', { name: /^Advanced/ });
    c.ok(await adv.count() === 1, 'not exactly one Advanced button');
    await adv.click(); await page.waitForTimeout(500);
    for (const n of ADVANCED) c.ok(await vis(n) === 1, `${n} does not show once Advanced is open`);
    await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/advanced_open.png` }).catch(() => {});
    await adv.click(); await page.waitForTimeout(300);
    for (const n of ADVANCED) c.ok(await vis(n) === 0, `${n} stays after Advanced closes`);
    const heads = await page.locator('[data-sort-head]').count(); const marks = await page.locator('[data-sort-marker]:visible').count();
    c.ok(heads >= 1 && marks >= heads, `sortable heads ${heads}, visible sort markers ${marks}`);
    console.log('SORT', JSON.stringify({ heads, marks, stats }));
    return c.failures;
  },
};
main(spec, import.meta.url);
