// REQ-1111 (gap of REQ-131/406): the Permission Required dialog's Copy button puts exactly the shown SQL on the clipboard, and the statement box scrolls.
// Read-only: opens Launch, ticks a catalog the App cannot read (or uses the partial-catalog button), never starts a run.
// Usage: [--catalog C (a catalog go/inspire cannot read; default: the first one the page flags)]
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-1111', title: 'Permission dialog: Copy puts the SQL on the clipboard, statement box scrolls', needs: [],
  route: () => '/#/launch',
  async steps(page, a) {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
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
    const dlg = page.locator('[data-permission-dialog]');
    c.ok(await dlg.count() === 1, `expected exactly one Permission Required dialog, found ${await dlg.count()}`);
    if (!(await dlg.count())) return c.failures;
    const adv = dlg.locator('[data-permission-advanced]');
    if (!(await adv.evaluate((d) => d.open))) { await adv.locator('summary').click(); await page.waitForTimeout(800); }
    const box = dlg.locator('[data-permission-box]');
    c.ok(await box.count() === 1, 'no statement box [data-permission-box]');
    const m = await box.evaluate((b) => { const s = getComputedStyle(b); const before = b.scrollTop; b.scrollTop = 99999; const moved = b.scrollTop > before; b.scrollTop = 0;
      return { overflowY: s.overflowY, maxH: s.maxHeight, sh: b.scrollHeight, ch: b.clientHeight, moved }; });
    console.log('BOX', JSON.stringify(m));
    c.ok(m.overflowY === 'auto' || m.overflowY === 'scroll', `statement box overflow-y is ${m.overflowY}`);
    c.ok(m.maxH !== 'none', 'statement box has no max-height');
    c.ok(m.sh <= m.ch || m.moved, `statement box overflows (${m.sh} > ${m.ch}) but does not scroll`);
    const shown = (await dlg.locator('[data-permission-statements]').allInnerTexts()).join('\n');
    c.ok(/GRANT /i.test(shown), 'no GRANT statement shown in the box');
    await page.evaluate(() => navigator.clipboard.writeText('SENTINEL')).catch(() => {});
    const copy = dlg.getByRole('button', { name: /^Copy$/ }).first();
    c.ok(await copy.count() === 1, 'no Copy button');
    if (await copy.count()) {
      await copy.click(); await page.waitForTimeout(1000);
      const clip = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => 'ERR ' + e.message);
      console.log('CLIPBOARD', JSON.stringify(clip.slice(0, 400)));
      c.ok(clip !== 'SENTINEL' && !clip.startsWith('ERR'), `Copy did not write the clipboard: ${clip.slice(0, 80)}`);
      const norm = (t) => t.replace(/\s+/g, ' ').trim();
      const stmts = shown.split('\n').map(norm).filter((l) => /^GRANT /i.test(l));
      for (const st of stmts) c.ok(norm(clip).includes(st), `clipboard lacks shown statement: ${st.slice(0, 80)}`);
      c.ok(/Copied/.test(await copy.innerText().catch(() => '')) || (await dlg.innerText()).includes('Copied'), 'button does not show Copied');
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
