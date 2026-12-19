// REQ-225 gap: the Permission Required dialog's Copy button puts only the GRANT statements on the clipboard, and the statement box scrolls.
// The server refusal is stubbed in the browser (page.route answers /api/ fetches with a 403 carrying `permissions`, the shape the real routes send, REQ-313);
// the dialog, Copy button, clipboard and box are the installed build's own. Each stubbed 403 is listed in spec.expectedBad so no other 4xx/5xx is hidden.
// Usage: no extra args. Facts print as FACTS lines in walk.log.
import { checks, main } from './rowwalk.mjs';
const N = 40;
export const STATEMENTS = Array.from({ length: N }, (_, i) => `GRANT SELECT ON TABLE walk_cat.walk_schema.walk_t${String(i).padStart(2, '0')} TO \`walk-principal\``);
export const spec = {
  id: 'REQ-225', title: 'Permission Required dialog: Copy copies only the GRANT statements; the statement box scrolls', needs: [],
  expectedBad: [],
  route: () => '/#/runs',
  async steps(page) {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    spec.expectedBad.length = 0;
    await page.route('**/api/**', (route) => {
      const req = route.request(); const u = new URL(req.url());
      if (!['fetch', 'xhr'].includes(req.resourceType()) || u.pathname.includes('access-request')) return route.continue();
      spec.expectedBad.push(`403 ${req.method()} ${u.pathname}`);
      return route.fulfill({ status: 403, contentType: 'application/json', body: JSON.stringify({ error: 'Permission denied', permissions: [{ statements: STATEMENTS, principal: 'walk-principal' }] }) });
    });
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.locator('[data-permission-dialog]').first().waitFor({ state: 'visible', timeout: 30000 });
  },
  async expect(page) {
    const c = checks();
    const dlg = page.locator('[data-permission-dialog]').first();
    if (!(await c.visible(dlg, 'Permission Required dialog not shown'))) return c.failures;
    const adv = dlg.locator('[data-permission-advanced]');
    if (!(await adv.evaluate((e) => e.open))) await adv.locator('summary').click();
    const box = dlg.locator('[data-permission-box]');
    const m = await box.evaluate((e) => { const s = getComputedStyle(e); return { overflowY: s.overflowY, maxHeight: s.maxHeight, scrollH: e.scrollHeight, clientH: e.clientHeight }; });
    const assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    console.log('FACTS box', JSON.stringify(m), 'assets', JSON.stringify(assets));
    c.ok(/auto|scroll/.test(m.overflowY), `box overflow-y is ${m.overflowY}, not scrollable`);
    c.ok(m.scrollH > m.clientH, `box does not overflow: scrollH ${m.scrollH} <= clientH ${m.clientH}`);
    const inView = await box.evaluate((e) => { const r = e.getBoundingClientRect(); return r.bottom <= innerHeight && r.top >= 0; });
    c.ok(inView, 'statement box is cut off by the viewport');
    const before = await box.evaluate((e) => e.scrollTop); await box.evaluate((e) => { e.scrollTop = e.scrollHeight; }); const after = await box.evaluate((e) => e.scrollTop);
    c.ok(after > before, 'box does not scroll');
    await box.evaluate((e) => { e.scrollTop = 0; });
    await dlg.getByRole('button', { name: 'Copy', exact: true }).click();
    // the dialog sets 'Copied' only after the clipboard write resolves, so wait for it (count() does not wait)
    const copiedOk = await dlg.getByRole('button', { name: 'Copied', exact: true }).waitFor({ state: 'visible', timeout: 5000 }).then(() => true, () => false);
    c.ok(copiedOk, 'Copy button did not turn to Copied');
    const clip = await page.evaluate(() => navigator.clipboard.readText().catch((e) => 'ERR ' + e.message));
    const lines = clip.split('\n').filter(Boolean);
    console.log('FACTS clipboard lines', lines.length, JSON.stringify(clip.slice(0, 160)));
    c.ok(lines.length === N, `clipboard has ${lines.length} lines, expected ${N}`);
    c.ok(lines.every((l) => /^GRANT .*;$/.test(l)), 'clipboard holds text that is not a GRANT statement');
    c.ok(clip === STATEMENTS.map((s) => s + ';').join('\n'), 'clipboard text differs from the statements shown');
    c.ok(!/[<>]|Rebuild|Try again|A user-authorization/i.test(clip), 'clipboard holds prose or markup');
    await page.screenshot({ path: 'shots/_probe.png' }).catch(() => {});
    return c.failures;
  },
};
main(spec, import.meta.url);
