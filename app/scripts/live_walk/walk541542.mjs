// REQ-541 + REQ-542, read only: in a built MVP App the work page opens One by one (REQ-542: wizard of steps, mode switch, compare toggle, Ask Genie in place, decision step)
// and the step shows its visual block (REQ-541: a drawn block, not an empty box). Never presses Mark done or a decide choice, so no record changes.
// Usage: WALK_APP = the built MVP App URL; optional --page PAGE_ID.
import { checks, main } from './rowwalk.mjs';
const btn = (p, name) => p.getByRole('button', { name, exact: true });
export const spec = {
  id: 'REQ-541-542', title: 'One by one wizard, compare, Ask Genie, decision step and visual block in the built MVP App (read only)', needs: [],
  route: () => '/',
  async steps(page, a) {
    const screen = btn(page, 'Screen').first();
    await screen.waitFor({ timeout: 60000 }).catch(() => {});
    if (await screen.count()) await screen.click();
    const open = btn(page, 'Work the list').first();
    await open.waitFor({ timeout: 60000 }).catch(() => {});
    if (await open.count()) { await open.click(); await page.waitForTimeout(1500); }
    const toggle = btn(page, 'One by one').first();
    await toggle.waitFor({ timeout: 90000 }).catch(() => {});
    await page.locator('section[data-focus], [data-focus-summary], [data-focus-mode] button[aria-pressed="true"]:text-is("All records")').first().waitFor({ timeout: 90000 }).catch(() => {});
    await page.waitForTimeout(1500);
    if (await toggle.count() && await toggle.getAttribute('aria-pressed') !== 'true') { await toggle.click(); await page.waitForTimeout(2000); }
    await page.locator('section[data-focus]').waitFor({ timeout: 45000 }).catch(() => {});
    a.modes = await page.locator('[aria-label="Work mode"] button').allInnerTexts().catch(() => []);
    a.compareBefore = await page.locator('[data-focus-compare]').count();
  },
  async expect(page, a) {
    const c = checks();
    const wiz = page.locator('section[data-focus]');
    c.ok(await wiz.count() > 0, 'REQ-542: One by one wizard (section[data-focus]) did not open');
    c.ok(a.modes.length >= 2, `REQ-542: mode switch shows ${a.modes.length} choices, wants All records and One by one`);
    c.ok(await page.locator('[data-focus-step] [data-focus-question]').count() > 0, 'REQ-542: no step question shown');
    c.ok(await page.locator('[data-focus-count]').count() > 0, 'REQ-542: no n of m counter');
    // REQ-541: the visual block is drawn (svg, canvas or child nodes), not an empty box; a hidden box is a record with no data for the block.
    const vis = page.locator('[data-focus-visual]:not([hidden])').first();
    const drawn = await vis.count() ? await vis.evaluate((el) => el.querySelectorAll('svg, canvas, [class*=viz], [data-viz]').length > 0 || el.children.length > 0) : false;
    a.visualDrawn = drawn;
    c.ok(drawn, 'REQ-541: no visual block drawn for the first step');
    if (await btn(page, 'Next').count()) { await btn(page, 'Next').click(); await page.waitForTimeout(800); await btn(page, 'Back').click().catch(() => {}); await page.waitForTimeout(500); a.steppedNextBack = true; }
    for (const m of ['Population', 'Cohort', 'History']) { const b = btn(page, m); if (await b.count()) { await b.click().catch(() => {}); await page.waitForTimeout(2000); a.compareModes = `${a.compareModes || ''}${m} `; } }
    c.ok(await page.locator('[data-focus-compare]').count() > 0 || a.compareModes, 'REQ-542: no compare toggle on any step');
    c.ok(await page.getByRole('button', { name: /Ask Genie about this/ }).count() > 0, 'REQ-542: no Ask Genie in place button');
    c.ok(await page.locator('[data-focus-decide], [aria-label="Decide"]').count() > 0 || await btn(page, 'Mark done').count() > 0, 'REQ-542: no decision step (Decide group or Mark done)');
    console.log(`REQ-541-542 modes=${a.modes.join('/')} visual=${a.visualDrawn} compare=${a.compareModes || 'none'}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
