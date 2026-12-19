// Path: Home, Get Started, Start New Discovery, Business Name, Next to the Data step, Let me choose, open the missing-grant control of a partly readable catalog.
// Usage: no arguments. One screenshot per viewport: shots/REQ-546_<viewport>.png. FAIL names what was seen; no partly readable catalog is BLOCKED (named in the failure).
import { checks, main } from './rowwalk.mjs';
const notes = () => (globalThis.__v592perm ||= {});
export const spec = {
  id: 'REQ-592_perm', title: 'Permission dialog: Copy button puts the SQL on the clipboard, statement box scrolls', needs: [],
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
    n.permDialog = await page.locator('[data-permission-dialog]').count();
    n.dialog = await page.locator('[role=dialog]').count();
    n.adv = await page.locator('[data-permission-advanced]').count();
    if (n.adv) {
      await page.locator('[data-permission-advanced] summary').first().click().catch(() => {}); await page.waitForTimeout(800);
      await page.evaluate(() => { window.__clip = null; const w = (t) => { window.__clip = t; return Promise.resolve(); }; try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: w, readText: () => Promise.resolve(window.__clip) }, configurable: true }); } catch { navigator.clipboard.writeText = w; } });
      n.box = await page.locator('[data-permission-box]').first().evaluate((el) => { const c = getComputedStyle(el); return { y: c.overflowY, max: c.maxHeight, scroll: el.scrollHeight, client: el.clientHeight }; }).catch(() => null);
      n.stmt = (await page.locator('[data-permission-statements]').first().innerText().catch(() => '')).trim();
      await page.getByRole('button', { name: /^Copy$/ }).first().click().catch(() => {}); await page.waitForTimeout(800);
      n.clip = await page.evaluate(() => window.__clip);
      n.label = await page.getByRole('button', { name: /^Copied$/ }).count();
    }
    n.dlgText = (await page.locator('[role=dialog]').first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 600);
  },
  async expect(page) {
    const c = checks(); const n = notes();
    c.ok(n.permDialog, 'BLOCKED: no permission dialog raised (row: ' + (n.rowText || 'none') + ')');
    if (!n.permDialog) return c.failures;
    c.ok(n.adv, 'no Advanced section: ' + n.dlgText);
    c.ok(n.box && n.box.y === 'auto' && n.box.max === '224px', 'statement box is not scrollable (overflowY auto, max-height 224px): ' + JSON.stringify(n.box));
    c.ok(n.stmt && /GRANT/i.test(n.stmt), 'no GRANT statement in the box: ' + (n.stmt || '').slice(0, 100));
    c.ok(n.clip && /GRANT/i.test(n.clip), 'Copy put no GRANT text on the clipboard: ' + String(n.clip).slice(0, 100));
    c.ok(n.label >= 1, 'Copy button did not change to Copied');
    console.log('V592PERM ' + JSON.stringify({ box: n.box, stmtLen: (n.stmt || '').length, clipLen: String(n.clip || '').length }));
    return c.failures;
  },
};
main(spec, import.meta.url);
