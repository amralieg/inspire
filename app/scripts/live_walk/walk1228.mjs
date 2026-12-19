// REQ-1228 gap: in the Permission Required dialog the Copy button puts the SQL on the clipboard and the statement box scrolls.
// Read-only: opens Launch, ticks a catalog the App cannot read, never starts a run. Usage: [--catalog C]
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'R1228_permission_copy', title: 'REQ-1228: permission dialog Copy puts the statements on the clipboard; statement box scrolls', needs: [],
  route: () => '/#/launch',
  async steps(page, a) {
    const settle = (ms) => page.waitForTimeout(ms);
    console.log('ASSETS', (await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()))).join(' '));
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 120000 }).catch(() => {});
    await settle(3000);
    const col = page.locator('div:has(> div > span:text-is("Catalogs"))').first();
    const boxes = col.getByRole('checkbox');
    const n = await boxes.count();
    console.log('CATALOG_BOXES', n);
    for (let i = 0; i < n; i++) {
      const box = boxes.nth(i);
      const name = (await box.locator('xpath=ancestor::*[self::label or self::li or self::div][1]').innerText().catch(() => '')).trim().split('\n')[0];
      if (a.catalog && name !== a.catalog) continue;
      await box.check({ force: true }).catch(() => {}); await settle(1500);
      if (await page.locator('[data-inspire-access-help],[data-catalog-partial]').count()) { console.log('FLAGGED', name); break; }
      await box.uncheck({ force: true }).catch(() => {});
    }
    const partial = page.getByRole('button', { name: 'Show the missing grant' }).first();
    if (await partial.count()) { await partial.click(); await settle(2500); }
  },
  async expect(page) {
    const c = checks();
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    const dlg = page.locator('[data-permission-dialog]');
    c.ok(await dlg.count() === 1, `expected exactly one Permission Required dialog, found ${await dlg.count()}`);
    if (!await dlg.count()) return c.failures;
    const adv = dlg.locator('[data-permission-advanced] > summary').first();
    if (await adv.count()) { await adv.click().catch(() => {}); await page.waitForTimeout(800); }
    const open = await dlg.locator('[data-permission-advanced]').evaluate((d) => d.open).catch(() => false);
    if (!open) { await adv.click().catch(() => {}); await page.waitForTimeout(800); }
    const box = dlg.locator('[data-permission-box]').first();
    c.ok(await box.count() === 1, 'scrollable statement box [data-permission-box] missing');
    if (await box.count()) {
      const m = await box.evaluate((e) => { const cs = getComputedStyle(e); return { oy: cs.overflowY, ch: e.clientHeight, sh: e.scrollHeight }; });
      console.log('BOX', JSON.stringify(m));
      c.ok(m.oy === 'auto' || m.oy === 'scroll', `statement box overflow-y is ${m.oy}`);
      c.ok(m.ch <= 240, `statement box taller than its cap: ${m.ch}px`);
      if (m.sh > m.ch) { await box.evaluate((e) => { e.scrollTop = e.scrollHeight; }); c.ok(await box.evaluate((e) => e.scrollTop > 0), 'box did not scroll'); }
      else console.log('BOX_NOT_OVERFLOWING (content fits; scroll capability = overflow-y auto)');
    }
    const shown = (await dlg.locator('[data-permission-statements]').allInnerTexts()).join('\n');
    const copy = dlg.getByRole('button', { name: /^Copy$/ }).first();
    c.ok(await copy.count() === 1, 'Copy button missing');
    if (await copy.count()) {
      await copy.click(); await page.waitForTimeout(800);
      const clip = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => 'CLIPERR ' + e.message);
      console.log('CLIP', JSON.stringify(clip.slice(0, 300)));
      c.ok(/GRANT /i.test(clip), 'clipboard text has no GRANT statement: ' + clip.slice(0, 120));
      const firstStmt = shown.split('\n').map((l) => l.trim()).find((l) => /^GRANT /i.test(l));
      if (firstStmt) c.ok(clip.includes(firstStmt), 'clipboard lacks the statement shown in the box');
      c.ok(/Copied/.test(await dlg.innerText()), 'button did not switch to Copied');
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
