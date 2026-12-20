// REQ-796: after Request Access on a no-access wizard Data-step catalog row, "Try again" sits beside it and only re-reads access (never sends a second request).
// The Request press is answered by the walk itself (page.route on POST /api/access-request) so no real access request reaches a data owner; /api/access-request/check is the real App endpoint.
import { checks, main } from './rowwalk.mjs';
const REQ_BTN = /^(Request Access|Let go\/inspire read)$/;
export const spec = {
  id: 'REQ-796', title: 'Wizard Data step: Try again beside Request Access', needs: [],
  route: () => '/',
  async steps(page, a) {
    a.r = { sent: 0, checked: 0, checkBodies: [] };
    await page.route('**/api/access-request', async (route) => {
      if (route.request().method() !== 'POST') return route.continue();
      a.r.sent++;
      const body = JSON.parse(route.request().postData() || '{}');
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ results: (body.objects || []).map((o) => ({ full_name: o.full_name, sent: true })) }) });
    });
    page.on('request', (rq) => { if (rq.method() === 'POST' && /\/api\/access-request\/check$/.test(rq.url())) { a.r.checked++; a.r.checkBodies.push(rq.postData()); } });
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await page.waitForTimeout(3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await page.waitForTimeout(2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Walk 796');
    const next = async () => { const b = page.getByRole('button', { name: 'Next', exact: true }); for (let t = 0; t < 60 && await b.isDisabled(); t++) await page.waitForTimeout(1000); await b.click(); await page.waitForTimeout(2500); };
    if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').click();
    await next();
    if (await page.locator('[data-wiz-step=path]').count()) { await page.locator('[data-wiz-path=discover]').click(); await next(); }
    await page.locator('[data-wiz-step=data]').waitFor({ timeout: 30000 });
    await page.locator('[data-wiz-kind=choose]').click();
    const step = page.locator('[data-wiz-step="find"], [data-wiz-step=data]').first();
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    const fold = page.getByRole('button', { name: /^Show \d+ catalogs? you cannot read$/ });
    await fold.waitFor({ timeout: 60000 });
    await fold.click();
    a.r.locked = await page.locator('tr[data-grid-row]').filter({ has: page.getByRole('button', { name: REQ_BTN }) }).count();
    a.r.catalog = await page.locator('tr[data-grid-row]').filter({ has: page.getByRole('button', { name: REQ_BTN }) }).first().getAttribute('data-grid-row');
    const row = page.locator(`tr[data-grid-row="${a.r.catalog}"]`); // pinned by name: once Request is pressed the row no longer matches the button filter
    await row.scrollIntoViewIfNeeded();
    a.r.tryBefore = await row.getByRole('button', { name: 'Try again' }).count();
    await row.getByRole('button', { name: REQ_BTN }).click();
    await row.getByRole('button', { name: 'Try again' }).waitFor({ timeout: 15000 });
    a.r.tryAfter = await row.getByRole('button', { name: 'Try again' }).count();
    a.r.sentAfterRequest = a.r.sent;
    await row.getByRole('button', { name: 'Try again' }).click();
    for (let t = 0; t < 30 && a.r.checked < 1; t++) await page.waitForTimeout(500);
    await page.waitForTimeout(2500);
    a.r.rowText = (await row.innerText().catch(() => '')).replace(/\s+/g, ' ');
    a.r.sentAfterTry = a.r.sent;
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.r.locked > 0, 'no catalog row with Request Access in the wizard Data step');
    c.ok(a.r.tryBefore === 0, 'Try again showed before Request was pressed');
    c.ok(a.r.sentAfterRequest === 1, `Request sent ${a.r.sentAfterRequest} requests, want 1`);
    c.ok(a.r.tryAfter === 1, 'Try again missing beside the requested row');
    c.ok(a.r.checked >= 1, 'Try again did not call /api/access-request/check');
    c.ok(a.r.sentAfterTry === 1, `Try again sent a request (total ${a.r.sentAfterTry})`);
    c.ok(/Accessible|Still no access/.test(a.r.rowText), `row after Try again: ${a.r.rowText}`);
    console.log('REQ-796', JSON.stringify(a.r));
    return c.failures;
  },
};
main(spec, import.meta.url);
