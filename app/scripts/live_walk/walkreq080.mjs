// REQ-080: the built App of a use case over a 10M-row result opens its Records list, page 1 and page 2, within the limit. Usage: --runid <run id> [--limitms 15000].
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-080-app', title: '10M-row built App: Records pages 1 and 2 open within the limit with a capped count', needs: ['runid'],
  route: (a) => `/run/${a.runid}/`,
  async steps(page, a) {
    a.badRecords = [];
    page.on('response', (r) => { if (r.url().includes('/api/records') && r.status() !== 200) a.badRecords.push(String(r.status())); });
    const pager = page.locator('.pager .pager-n').first();
    const started = Date.now();
    if (!(await pager.waitFor({ state: 'visible', timeout: 20000 }).then(() => true, () => false))) await page.getByRole('link', { name: /records/i }).first().click().catch(() => {});
    await pager.waitFor({ state: 'visible', timeout: 120000 });
    a.firstMs = Date.now() - started;
    a.firstText = (await pager.innerText()).trim();
    const next = Date.now();
    await page.getByRole('button', { name: 'Next page' }).first().click();
    await page.waitForFunction((t) => (document.querySelector('.pager .pager-n')?.innerText || '').trim() !== t, a.firstText, { timeout: 120000 });
    a.secondMs = Date.now() - next;
    a.secondText = (await pager.innerText()).trim();
  },
  async expect(page, a) {
    const c = checks();
    const limit = Number(a.limitms || 15000);
    if (!(await c.visible(page.locator('.pager .pager-n'), 'no pager on the Records list'))) return c.failures;
    c.ok(await page.locator('table tbody tr').count() > 0, 'the Records list shows no rows');
    const shown = (await page.locator('.pager .pager-n').first().innerText()).trim();
    c.ok(/more than/.test(shown), `the count line is not capped: "${shown}"`);
    c.ok((a.firstMs ?? Infinity) <= limit, `page 1 took ${a.firstMs} ms, limit ${limit} ms`);
    c.ok((a.secondMs ?? Infinity) <= limit, `page 2 took ${a.secondMs} ms, limit ${limit} ms`);
    c.ok(!!a.secondText && a.secondText !== a.firstText, `the pager text did not change on page 2: "${a.secondText}"`);
    c.ok((a.badRecords || []).length === 0, `/api/records answered ${(a.badRecords || []).join(',')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
