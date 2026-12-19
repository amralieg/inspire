// REQ-645: a signed-in person who cannot read a catalog clicks that row's Request button in the Start picker. The answer is a real Request for Access
// sent to the data owner ("Request sent"), or, when the workspace has no destination, neutral copy-the-SQL wording that never blames the App or the person
// ("cannot ask for access on your behalf" must not appear). Run as a restricted identity: pass --noread CATALOG, a catalog that identity cannot read.
import { checks, main } from './rowwalk.mjs';
const BLAME = /cannot ask for access|on your behalf|embarrass|your fault/i;
export const spec = {
  id: 'REQ-645', title: 'Request Access from an unreadable catalog row: sent to the owner, or neutral copy-the-SQL fallback, never blame', needs: ['noread'],
  route: () => '/#/home',
  async steps(page, a) {
    a.obs = { api: [] };
    page.on('response', async (res) => {
      const u = res.url();
      if (/\/api\/(access|rfa|request)|access-request|\/api\/catalogs/.test(u)) a.obs.api.push(`${res.request().method()} ${u.split('/api/')[1]?.split('?')[0]} ${res.status()}`);
    });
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
    const tog = page.locator('[data-grid-locked-toggle]');
    if (await tog.count() && (await tog.first().getAttribute('aria-expanded')) !== 'true') { await tog.first().click(); await page.waitForTimeout(800); }
    const row = page.locator(`[data-grid-row="${a.noread}"]`);
    a.obs.rowFound = await row.count();
    a.obs.rowState = a.obs.rowFound ? await row.first().getAttribute('data-grid-state') : null;
    if (a.obs.rowFound) {
      const ask = row.first().getByRole('button', { name: /Request Access|Let go\/inspire read/ });
      try { await ask.click({ timeout: 20000 }); } catch (e) {
        // the row's own text and buttons say why there is nothing to click (Checking access, Could not check access, ...)
        const t = (await row.first().innerText()).replace(/\s+/g, ' ').slice(0, 300);
        const bs = await row.first().getByRole('button').evaluateAll((l) => l.map((b) => b.getAttribute('aria-label') || b.textContent));
        throw new Error(`no clickable Request button; state=${a.obs.rowState} row="${t}" buttons=${JSON.stringify(bs)}`);
      }
      await page.waitForTimeout(8000);
      a.obs.rowText = (await row.first().innerText()).replace(/\s+/g, ' ').slice(0, 400);
    }
  },
  async expect(page, a) {
    const c = checks(); const o = a.obs || {};
    c.ok(o.rowFound > 0, `catalog row ${a.noread} not listed (api=${JSON.stringify(o.api)})`);
    if (!o.rowFound) return c.failures;
    const body = (await page.locator('body').innerText()).replace(/\s+/g, ' ');
    c.ok(!BLAME.test(body), `blame wording on the page: ${(BLAME.exec(body) || [''])[0]}`);
    const sent = /Request sent/.test(o.rowText || '');
    const neutral = /Databricks admin|copy|SQL|owner/i.test(body) && !/Not sent: .*cannot/i.test(body);
    c.ok(sent || neutral, `after Request: neither "Request sent" nor neutral copy-SQL text; row="${o.rowText}"`);
    a.obs.outcome = sent ? 'sent' : 'fallback';
    console.log(`OBS ${JSON.stringify({ state: o.rowState, outcome: a.obs.outcome, row: o.rowText, api: o.api, assets: o.assets })}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
