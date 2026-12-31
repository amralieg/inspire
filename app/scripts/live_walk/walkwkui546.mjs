// wkui (REQ-546): the access request dialog merges similar items under the same parent (one row per parent, not per table) and scrolls (bordered box, max height 256px, overflow auto); no copy-tables route.
// Path: Home, Get Started, Start New Discovery, Business Name, Next to the Data step, Let me choose, open the missing-grant control of a partly readable catalog.
// Usage: no arguments. One screenshot per viewport: shots/REQ-546_<viewport>.png. FAIL names what was seen; no partly readable catalog is BLOCKED (named in the failure).
import { checks, main } from './rowwalk.mjs';
const notes = () => (globalThis.__wkui546 ||= {});
export const spec = {
  id: 'REQ-546', title: 'Access request dialog: similar items merged under a parent, scrollable', needs: [],
  expectedBad: ['403 POST /api/run/check'], // the partly readable catalog is refused on purpose: that 403 is what raises the dialog
  route: () => '/#/home',
  async steps(page, a) {
    const n = notes();
    await page.getByRole('button', { name: 'Get Started' }).first().click(); await page.waitForTimeout(2500);
    await page.getByRole('button', { name: 'Start New Discovery' }).first().click(); await page.waitForTimeout(2000);
    await page.getByLabel('Business Name', { exact: true }).fill('Live walk');
    const next = page.getByRole('button', { name: 'Next', exact: true });
    for (let k = 0; k < 3 && !(await page.locator('[data-wiz-step=data]').count()); k++) {
      if (await page.locator('[data-wiz-path=discover]').count()) await page.locator('[data-wiz-path=discover]').first().click().catch(() => {});
      for (let w = 0; w < 20 && (await next.isDisabled().catch(() => true)); w++) await page.waitForTimeout(1000);
      await next.click(); await page.waitForTimeout(2500);
    }
    await page.locator('[data-wiz-step=data]').waitFor({ timeout: 30000 });
    await page.locator('[data-wiz-kind=choose]').click(); await page.waitForTimeout(3000);
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 300000 }).catch(() => {});
    n.partial = await page.locator('[data-catalog-partial]').evaluateAll((es) => es.map((e) => e.getAttribute('data-catalog-partial')));
    if (n.partial.length) await page.locator('[data-catalog-partial] button').first().click();
    else { // the App reads only part of the picked catalog: tick it (a.catalog, default amrali_cat) and press Next, which raises the permission dialog
      const cat = a.catalog || 'amrali_cat';
      await page.locator('[data-grid-row]').first().waitFor({ timeout: 60000 }).catch(() => {});
      const row = page.locator(`[data-grid-row="${cat}"]`).first();
      n.ticked = await row.count();
      if (n.ticked) { await row.getByRole('checkbox').first().check({ force: true }).catch(() => {}); await page.waitForTimeout(2500); }
      n.rowText = (await row.innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200);
      await page.getByRole('button', { name: 'Next', exact: true }).click({ timeout: 10000 }).catch(() => {});
      await page.locator('[data-permission-dialog]').first().waitFor({ timeout: 30000 }).catch(() => {});
    }
    await page.locator('[data-request-links]').first().waitFor({ timeout: 30000 }).catch(() => {});
    n.permDialog = await page.locator('[data-permission-dialog]').count();
    n.dialog = await page.locator('[role=dialog]').count();
    if (await page.locator('[data-request-links]').count()) {
      n.links = await page.locator('[data-request-links]').first().evaluate((el) => ({
        rows: el.querySelectorAll('[data-request-row]').length,
        items: el.querySelectorAll('a').length,
        text: el.innerText.slice(0, 600),
        parents: [...el.querySelectorAll('[data-request-row]')].map((r) => (r.innerText || '').split('\n')[0].slice(0, 80)),
      }));
      n.box = await page.locator('[data-request-links] [data-request-box]').first().evaluate((el) => { const c = getComputedStyle(el); return { y: c.overflowY, max: c.maxHeight, border: c.borderTopWidth, scroll: el.scrollHeight, client: el.clientHeight }; }).catch(() => null);
    }
    n.reasonNames = await page.locator('[data-permission-dialog] p.text-text-secondary').evaluateAll((ps) => ps.map((p) => (p.innerText || '').split(',').length)).catch(() => []); // REQ-546: the reason line names at most three tables
    n.copy = await page.getByRole('button', { name: /Copy (the )?tables|Copy into/i }).count();
    n.dlgText = (await page.locator('[role=dialog]').first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 800);
  },
  async expect(page) {
    const c = checks(); const n = notes();
    c.ok((n.partial && n.partial.length) || n.permDialog, 'BLOCKED: no partly readable catalog and no permission dialog after ticking the catalog (row: ' + (n.rowText || 'none') + ')');
    if (!(n.partial?.length || n.permDialog)) return c.failures;
    c.ok(n.links, 'the missing-grant control opened no [data-request-links] list: ' + (n.dlgText || ''));
    if (!n.links) return c.failures;
    c.ok(n.links.rows >= 1, 'no [data-request-row] parent rows');
    c.ok(n.links.rows <= n.links.items || n.links.items === 0, `parent rows ${n.links.rows} exceed item links ${n.links.items}: not merged`);
    c.ok(new Set(n.links.parents).size === n.links.parents.length, 'two parent rows carry the same parent: ' + JSON.stringify(n.links.parents));
    c.ok(n.box && n.box.y === 'auto' && n.box.max === '256px', 'request list is not a scrollable box (overflowY auto, max-height 256px): ' + JSON.stringify(n.box));
    c.ok(!(n.reasonNames || []).some((k) => k > 3), 'the dialog reason line lists every table instead of counting them: ' + JSON.stringify(n.reasonNames));
    c.ok(n.copy === 0, 'a copy-tables control is offered');
    console.log('WKUI546 ' + JSON.stringify({ partial: n.partial, rows: n.links.rows, items: n.links.items, parents: n.links.parents, box: n.box }));
    return c.failures;
  },
};
main(spec, import.meta.url);
