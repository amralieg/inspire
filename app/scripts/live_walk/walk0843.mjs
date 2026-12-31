// REQ-0843 / REQ-0844: expanding a catalog in the Data picker lists its schemas within one picker budget, and no SHOW SCHEMAS the picker stopped waiting for stays running.
// Usage: [--cat <catalog, default amrali_wwi>] [--budget-ms 40000]. Needs WALK_HOST + WALK_TOKEN to read the warehouse's query history.
import { checks, main } from './rowwalk.mjs';
import { settle } from './walklib.mjs';

const HOST = () => (process.env.WALK_HOST || '').replace(/\/$/, '');
export const spec = {
  id: 'REQ-0843',
  title: 'Expanding a catalog lists its schemas within one budget and leaves no SHOW SCHEMAS running',
  needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    const cat = a.cat || 'amrali_wwi';
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await settle(page, 3000);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await settle(page, 2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
    const next = page.getByRole('button', { name: 'Next', exact: true });
    await next.waitFor({ timeout: 30000 }); await next.click(); await settle(page, 2500);
    if (await page.locator('[data-wiz-step=path]').count()) {
      await page.locator('[data-wiz-path=discover]').click();
      await next.click(); await settle(page, 2500);
    }
    await page.locator('[data-wiz-step=data]').waitFor({ timeout: 30000 });
    await page.locator('[data-wiz-kind=choose]').click(); await settle(page, 3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    const expand = page.getByRole('button', { name: `Expand ${cat}`, exact: true });
    await expand.waitFor({ timeout: 120000 });
    a.startedAt = Date.now();
    await expand.click();
    await page.getByRole('button', { name: new RegExp(`^Expand ${cat}\\.`) }).first().waitFor({ timeout: 120000 }).catch(() => {});
    a.tookMs = Date.now() - a.startedAt;
    await settle(page, 2000);
  },
  async expect(page, a) {
    const c = checks();
    const cat = a.cat || 'amrali_wwi';
    const budget = Number(a['budget-ms']) || 40000;
    const schemas = await page.getByRole('button', { name: new RegExp(`^Expand ${cat}\\.`) }).count();
    c.ok(schemas > 0, `no schema of ${cat} is listed after the expand`);
    c.ok(a.tookMs <= budget + 5000, `the schema list took ${a.tookMs} ms, over one picker budget (${budget} ms)`);
    // REQ-0844: no SHOW SCHEMAS of this walk is still RUNNING or PENDING in the warehouse's query history a moment after the expand.
    if (HOST() && process.env.WALK_TOKEN) {
      const since = a.startedAt - 5000;
      const r = await fetch(`${HOST()}/api/2.0/sql/history/queries?max_results=100`, { headers: { Authorization: `Bearer ${process.env.WALK_TOKEN}` } });
      const j = await r.json().catch(() => ({}));
      const mine = (j.res || []).filter((q) => /^SHOW SCHEMAS IN/i.test(q.query_text || '') && Number(q.query_start_time_ms) >= since);
      const stuck = mine.filter((q) => ['RUNNING', 'QUEUED'].includes(q.status));
      c.ok(r.status === 200, `query history answered HTTP ${r.status}`);
      c.ok(!stuck.length, `${stuck.length} SHOW SCHEMAS still ${stuck.map((q) => q.status).join(',')} after the picker answered`);
      a.shows = mine.map((q) => q.status);
    }
    console.log(`REQ-0843 expand took ${a.tookMs} ms, ${schemas} schemas listed, SHOW SCHEMAS statuses ${JSON.stringify(a.shows || 'n/a')}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
