// REQ-521: Start picker lists what the person can read; the "Show tables I can't read yet" box is unticked by default; ticking it lists
// unreadable objects each with a "Request access to <name>" box; picking one shows the Request Access button. Nothing is sent.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-521', title: 'Start picker: Show everything unticked, Request Access button', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    a.obs = {};
    a.obs.assets = await page.evaluate(() => [...new Set((document.documentElement.outerHTML.match(/assets\/index-[\w.-]+\.(?:js|css)/g) || []))]);
    await page.getByRole('button', { name: 'Get Started' }).first().click({ timeout: 20000 });
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click({ timeout: 20000 });
    await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
    const next = async () => { const b = page.getByRole('button', { name: 'Next', exact: true }); await b.waitFor({ timeout: 20000 }); await b.click(); await page.waitForTimeout(2500); };
    await next();
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(); }
    await page.locator('[data-wiz-step=data]').waitFor({ timeout: 30000 });
    await page.locator('[data-wiz-kind=choose]').click();
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 120000 }).catch(() => {});
    await page.waitForTimeout(3000);
    a.obs.accessible = await page.locator('[data-grid-status]').filter({ hasText: 'Accessible' }).count();
    a.obs.rowRequestButtons = await page.getByRole('button', { name: /^(Request Access|Let go\/inspire read)$/ }).count();
    a.obs.gridRows = await page.locator('[data-grid-row]').count();
    a.obs.showText = await page.getByText(/show (everything|tables)/i).count();
    const box = page.getByLabel("Show tables I can't read yet");
    a.obs.boxCount = await box.count();
    a.obs.defaultTicked = a.obs.boxCount ? await box.first().isChecked() : null;
    a.obs.reqBefore = await page.locator('input[aria-label^="Request access to "]').count();
    a.obs.buttonBefore = await page.getByRole('button', { name: 'Request Access', exact: true }).count();
    if (a.obs.boxCount) { await box.first().check(); await page.waitForTimeout(5000); }
    a.obs.reqAfter = await page.locator('input[aria-label^="Request access to "]').count();
    if (a.obs.reqAfter) { await page.locator('input[aria-label^="Request access to "]').first().check(); await page.waitForTimeout(1000); }
    a.obs.buttonAfter = await page.getByRole('button', { name: 'Request Access', exact: true }).count();
    console.log('OBS ' + JSON.stringify(a.obs));
  },
  async expect(page, a) {
    const c = checks(); const o = a.obs || {};
    c.ok(o.boxCount === 1, `Show-everything box count ${o.boxCount}`);
    c.ok(o.defaultTicked === false, `Show-everything default ticked=${o.defaultTicked}`);
    c.ok(o.reqBefore === 0, `request boxes before ticking: ${o.reqBefore}`);
    c.ok(o.buttonBefore === 0, 'Request Access button shown before any pick');
    c.ok(o.reqAfter > 0, 'ticking Show-everything listed no object with a request box (no unreadable object on this workspace?)');
    c.ok(o.buttonAfter === 1, `Request Access button count after a pick: ${o.buttonAfter}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
