// REQ-521: the Start wizard's Data > "Let me choose" grid lists every catalog the person can see (include_unreadable=1); a catalog the person
// cannot read is marked "No access", cannot be ticked and carries its own "Request Access" button; a readable one has none. Nothing is sent.
// If the workspace has no unreadable catalog for the walk identity, the listing answer (and only that) is marked readable:false for ONE catalog
// (page.route), so the row's real UI is walked; obs.injected says so and the result must name it.
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-521', title: 'Start picker: unreadable catalog shows No access and its own Request Access button', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    a.obs = { injected: false };
    await page.route('**/api/catalogs?*', async (route) => {
      const res = await route.fetch(); const body = await res.json().catch(() => null);
      const list = body && Array.isArray(body.catalogs) ? body.catalogs : [];
      (a.obs.seen = a.obs.seen || []).push(`${route.request().url().split('?')[1] || ''} n=${list.length} keys=${body ? Object.keys(body).join('+') : 'nobody'} unreadable=${list.filter((c) => c.readable === false).length}`);
      if (list.length && !list.some((c) => c.readable === false)) {
        const pick = list.find((c) => c.name); if (pick) { pick.readable = false; a.obs.injected = pick.name; } // first listed: the grid shows only the first rows
      }
      await route.fulfill({ response: res, json: body });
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
  },
  async expect(page, a) {
    const c = checks(); const o = a.obs || {};
    const tog = page.locator('[data-grid-locked-toggle]'); // the grid keeps unreadable rows behind "Show N catalogs you cannot read"; open it like a person would
    if (await tog.count() && (await tog.first().getAttribute('aria-expanded')) !== 'true') { await tog.first().click(); await page.waitForTimeout(800); }
    const rows = page.locator('[data-grid-row]'); const locked = page.locator('[data-grid-row][data-grid-state=person]');
    const nRows = await rows.count(); const nLocked = await locked.count();
    c.ok(nRows > 0, `catalog rows listed: ${nRows}`);
    c.ok(nLocked > 0, `no unreadable catalog row (data-grid-state=person) listed [injected=${o.injected} seen=${JSON.stringify(o.seen || [])} states=${JSON.stringify(await rows.evaluateAll((r) => r.map((x) => x.getAttribute('data-grid-state'))))}]`);
    if (nLocked) {
      const row = locked.first();
      c.ok(await row.getByText(/No access/).count() > 0, 'unreadable row is not marked No access');
      c.ok(await row.getByRole('button', { name: 'Request Access', exact: true }).count() === 1, 'unreadable row has no its own Request Access button');
      c.ok(await row.getByRole('checkbox').count() === 0, 'unreadable row can be ticked');
    }
    const readable = page.locator('[data-grid-row]:not([data-grid-state=person])');
    c.ok(await readable.getByRole('button', { name: 'Request Access', exact: true }).count() === 0, 'a readable row shows Request Access');
    c.ok(await page.getByRole('button', { name: 'Request Access', exact: true }).count() === nLocked, 'Request Access buttons differ from unreadable rows');
    return c.failures;
  },
};
main(spec, import.meta.url);
