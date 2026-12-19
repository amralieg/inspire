// REQ-248 gap: in the Permission Required dialog the Copy button puts exactly the shown GRANT statements on the clipboard,
// and the statement box scrolls when the statements are taller than the box.
// Read-only: opens Launch, ticks every catalog the App cannot read (so the dialog lists as many grants as the workspace gives), never starts a run.
// Usage: [--catalog C (only this catalog)] [--max N (stop after N flagged catalogs, default 6: ticking all of them floods the browser with ERR_INSUFFICIENT_RESOURCES)]
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'R248_permission_copy_scroll', title: 'Permission dialog: Copy puts the shown statements on the clipboard; the statement box scrolls', needs: [],
  route: () => '/#/launch',
  async steps(page, a) {
    const settle = (ms) => page.waitForTimeout(ms);
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    console.log('ASSETS', (await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()))).join(' '));
    const maxFlagged = Number(a.max || 6); let flagged = 0;
    // the first page load can precede the server's access probe (cold cache: desktop found 0 flagged catalogs in 84 ticks, v248r6): rescan once after a reload
    for (let attempt = 0; attempt < 2 && !flagged; attempt++) {
      if (attempt) { console.log('RELOAD no catalog flagged on the first pass'); await page.reload({ waitUntil: 'load' }).catch(() => {}); }
      await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 120000 }).catch(() => {});
      await settle(attempt ? 8000 : 3000);
      const col = page.locator('div:has(> div > span:text-is("Catalogs"))').first();
      // catalog rows are <button title=name> toggles (the box is a styled div), not input checkboxes
      const boxes = col.locator('button[title]:has(span.font-mono)');
      const n = await boxes.count();
      console.log('CATALOG_BOXES', n);
      for (let i = 0; i < n && flagged < maxFlagged; i++) {
        const box = boxes.nth(i);
        const name = ((await box.getAttribute('title').catch(() => '')) || '').trim();
        if (a.catalog && name !== a.catalog) continue;
        await box.click({ force: true }).catch(() => {}); await settle(1500);
        // the access check answers slowly at the laptop viewport: poll up to 10 s for the flag before unticking
        const flag = page.locator('[data-inspire-access-help],[data-catalog-partial]');
        await flag.first().waitFor({ state: 'attached', timeout: attempt ? 4000 : 10000 }).catch(() => {});
        if (await flag.count()) { console.log('FLAGGED', name); flagged++; if (a.catalog) break; } else await box.click({ force: true }).catch(() => {});
      }
    }
    const partial = page.getByRole('button', { name: 'Show the missing grant' }).first();
    if (await partial.count()) { await partial.click(); await settle(2500); }
  },
  async expect(page) {
    const c = checks();
    const dlg = page.locator('[data-permission-dialog]');
    c.ok(await dlg.count() === 1, `expected exactly one Permission Required dialog, found ${await dlg.count()}`);
    if (!await dlg.count()) return c.failures;
    const adv = dlg.locator('[data-permission-advanced]');
    if (!(await adv.evaluate((d) => d.open))) { await adv.locator('summary').click(); await page.waitForTimeout(600); }
    // the shown statements, in order
    const shown = (await dlg.locator('[data-permission-statements]').allInnerTexts()).join('\n');
    c.ok(/GRANT /i.test(shown), 'no GRANT statement is shown in the statement box');
    // scrollable box
    const box = dlg.locator('[data-permission-box]');
    c.ok(await box.count() === 1, 'statement box [data-permission-box] missing');
    const m = await box.evaluate((el) => {
      const cs = getComputedStyle(el);
      const before = el.scrollTop;
      el.scrollTop = el.scrollHeight;
      return { overflowY: cs.overflowY, maxHeight: cs.maxHeight, clientHeight: el.clientHeight, scrollHeight: el.scrollHeight, moved: el.scrollTop > before };
    });
    console.log('BOX', JSON.stringify(m));
    c.ok(m.overflowY === 'auto' || m.overflowY === 'scroll', `statement box overflow-y is ${m.overflowY}`);
    c.ok(m.maxHeight !== 'none', 'statement box has no max-height');
    if (m.scrollHeight > m.clientHeight) c.ok(m.moved, 'statement box is taller than its frame but did not scroll');
    else console.log('BOX_NOT_OVERFLOWING statements fit the box: scroll proven by computed style only');
    // Copy button: clipboard text is exactly the shown statements (each ends with ;)
    await page.evaluate(() => navigator.clipboard.writeText('SENTINEL')).catch(() => {});
    const copy = dlg.getByRole('button', { name: /^Copy$/ });
    c.ok(await copy.count() === 1, `expected one Copy button, found ${await copy.count()}`);
    if (await copy.count()) {
      await copy.click(); await page.waitForTimeout(800);
      const clip = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => `READ-ERROR ${e.message}`);
      const want = shown.split('\n').map((l) => l.trim()).filter(Boolean).join('\n');
      console.log('CLIPBOARD_LEN', clip.length, 'SHOWN_LEN', want.length);
      c.ok(clip.trim() === want, `clipboard text differs from the shown statements (clipboard ${JSON.stringify(clip.slice(0, 160))})`);
      c.ok(/^Copied$/.test((await dlg.getByRole('button', { name: /^Copied$/ }).first().innerText().catch(() => '')).trim()), 'Copy button did not change to Copied');
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
