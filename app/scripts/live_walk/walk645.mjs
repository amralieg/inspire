// REQ-645: on the Start picker an unreadable object offers Request Access; clicking it sends a real request or shows a neutral line, never "cannot ask for access on your behalf".
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-645', title: 'Request Access sends a request or shows a neutral line, never the blame sentence', needs: [],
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
    if (a.obs.buttonAfter) { await page.getByRole('button', { name: 'Request Access', exact: true }).first().click(); await page.waitForTimeout(8000); }
    a.obs.body = await page.evaluate(() => document.body.innerText);
    a.obs.outcome = (a.obs.body.match(/Request (sent|not sent)[^\n]{0,200}|Ask your Databricks admin[^\n]{0,200}|no one has set up where access requests[^\n]{0,200}/i) || [''])[0];
    console.log('OBS ' + JSON.stringify({ ...a.obs, body: undefined }));
  },
  async expect(page, a) {
    const c = checks(); const o = a.obs || {};
    c.ok(o.reqAfter > 0, 'no unreadable object listed on this workspace, so Request Access cannot be walked');
    c.ok(o.buttonAfter === 1, `Request Access button count after a pick: ${o.buttonAfter}`);
    c.ok(!/cannot ask for access on your behalf/i.test(o.body || ''), 'the blame sentence is on the page');
    c.ok(!!o.outcome, 'no request outcome line after clicking Request Access');
    return c.failures;
  },
};
main(spec, import.meta.url);
