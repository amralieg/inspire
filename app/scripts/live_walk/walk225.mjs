// REQ-225 gap: in the Permission Required dialog the Copy button puts exactly the GRANT statements on the clipboard and the statement box scrolls.
// Opens Launch, ticks a catalog the App cannot read (or the partial-catalog button) as walk313 does, never starts a run.
// Usage: [--catalog C]
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-225', title: 'Permission dialog: Copy button clipboard text and scrollable statement box', needs: [],
  route: () => '/#/launch',
  async steps(page, a) {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    console.log('ASSETS', (await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()))).join(' '));
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 120000 }).catch(() => {});
    await page.waitForTimeout(3000);
    const col = page.locator('div:has(> div > span:text-is("Catalogs"))').first();
    const boxes = col.getByRole('checkbox');
    const n = await boxes.count();
    console.log('CATALOG_BOXES', n);
    for (let i = 0; i < n; i++) {
      const box = boxes.nth(i);
      const name = (await box.locator('xpath=ancestor::*[self::label or self::li or self::div][1]').innerText().catch(() => '')).trim().split('\n')[0];
      if (a.catalog && name !== a.catalog) continue;
      await box.check({ force: true }).catch(() => {}); await page.waitForTimeout(1500);
      if (await page.locator('[data-inspire-access-help],[data-catalog-partial],[data-permission-dialog]').count()) { console.log('FLAGGED', name); break; }
      await box.uncheck({ force: true }).catch(() => {});
    }
    const partial = page.getByRole('button', { name: 'Show the missing grant' }).first();
    if (await partial.count() && !(await page.locator('[data-permission-dialog]').count())) { await partial.click(); await page.waitForTimeout(2500); }
  },
  async expect(page) {
    const c = checks();
    const dlg = page.locator('[data-permission-dialog]');
    if (!c.ok(await dlg.count() === 1, `expected exactly one Permission Required dialog, found ${await dlg.count()}`)) return c.failures;
    await dlg.getByText('Advanced', { exact: true }).first().click().catch(() => {});
    await page.waitForTimeout(800);
    const box = dlg.locator('[data-permission-box]');
    if (!c.ok(await box.count() === 1, 'statement box [data-permission-box] not shown')) return c.failures;
    const shown = await dlg.locator('[data-permission-statements]').evaluateAll((l) => l.map((e) => e.textContent));
    c.ok(shown.length > 0 && shown.every((s) => /GRANT /.test(s)), 'no GRANT statements shown in the statement box');
    const geo = await box.evaluate((e) => { const cs = getComputedStyle(e); return { overflowY: cs.overflowY, maxHeight: cs.maxHeight, scrollHeight: e.scrollHeight, clientHeight: e.clientHeight }; });
    console.log('BOX', JSON.stringify(geo));
    c.ok(geo.overflowY === 'auto' && geo.maxHeight !== 'none', `statement box is not scrollable: ${JSON.stringify(geo)}`);
    if (geo.scrollHeight > geo.clientHeight) {
      await box.evaluate((e) => { e.scrollTop = e.scrollHeight; });
      c.ok(await box.evaluate((e) => e.scrollTop) > 0, 'statement box overflows but did not scroll');
      const last = dlg.locator('[data-permission-statements]').last();
      c.ok(await last.isVisible(), 'last statement not reachable by scrolling');
      await box.evaluate((e) => { e.scrollTop = 0; });
    } else console.log('BOX does not overflow at this viewport: scroll not exercised');
    const copy = dlg.getByRole('button', { name: 'Copy', exact: true });
    if (!c.ok(await copy.count() === 1, 'Copy button not found')) return c.failures;
    await copy.click();
    await page.waitForTimeout(500);
    c.ok(await dlg.getByRole('button', { name: 'Copied', exact: true }).count() === 1, 'button did not change to Copied');
    const clip = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => `ERR ${e.message}`);
    const want = shown.flatMap((s) => s.split('\n')).filter(Boolean);
    console.log('CLIPBOARD_LINES', clip.split('\n').length, 'SHOWN_LINES', want.length);
    c.ok(clip === want.join('\n'), `clipboard text differs from the shown statements: ${clip.slice(0, 200)}`);
    c.ok(clip.split('\n').every((l) => /^GRANT .*;$/.test(l)), 'clipboard holds a line that is not a GRANT statement ending with a semicolon');
    return c.failures;
  },
};
main(spec, import.meta.url);
