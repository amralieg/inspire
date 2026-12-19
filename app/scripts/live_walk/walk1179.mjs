// REQ-1179 gap: the permission dialog's Copy button puts the statements on the clipboard and the statement box scrolls (max-h-56, overflow-y auto).
// Read-only: opens Launch, ticks a catalog the App cannot read (or the partial-catalog button), opens Advanced, clicks Copy; never starts a run.
// Usage: [--catalog C]
import { checks, main } from './rowwalk.mjs';
let got = {};
export const spec = {
  id: 'REQ-1179_copy', title: 'Permission dialog: Copy puts the SQL on the clipboard, statement box scrolls', needs: [],
  route: () => '/#/launch',
  async steps(page, a) {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch((e) => console.log('GRANT_CLIP', e.message.slice(0, 100)));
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
    await page.waitForTimeout(5000); // the access check settles first: it folds Advanced once it offers the request
    const det = dlg.locator('[data-permission-advanced]').first();
    if (!(await det.evaluate((e) => e.open).catch(() => false))) { await det.locator('> summary').click().catch(() => {}); await page.waitForTimeout(800); }
    console.log('ADV_OPEN', await det.evaluate((e) => e.open).catch(() => 'none'), 'DIALOG', (await dlg.innerText()).replace(/\s+/g, ' ').slice(0, 700));
    const box = dlg.locator('[data-permission-box]').first();
    c.ok(await box.count() === 1, 'statement box [data-permission-box] missing');
    if (await box.count()) {
      got.box = await box.evaluate((e) => { const s = getComputedStyle(e); return { overflowY: s.overflowY, maxHeight: s.maxHeight, clientHeight: e.clientHeight, scrollHeight: e.scrollHeight }; });
      console.log('BOX', JSON.stringify(got.box));
      c.ok(got.box.overflowY === 'auto' || got.box.overflowY === 'scroll', `box overflow-y is ${got.box.overflowY}`);
      c.ok(got.box.clientHeight <= 224, `box taller than 14rem: ${got.box.clientHeight}`);
      if (got.box.scrollHeight > got.box.clientHeight) {
        got.scrolled = await box.evaluate((e) => { e.scrollTop = e.scrollHeight; return e.scrollTop; });
        c.ok(got.scrolled > 0, 'box has more content than fits but did not scroll');
      } else console.log('BOX_NO_OVERFLOW (content fits; scroll CSS asserted)');
    }
    const sql = await dlg.locator('[data-permission-statements]').allInnerTexts();
    c.ok(sql.join('').includes('GRANT'), 'no GRANT statements shown');
    const copy = dlg.getByRole('button', { name: /^Copy$|^Copied$/ }).first();
    c.ok(await copy.count() === 1, 'Copy button missing');
    if (await copy.count()) {
      await copy.click(); await page.waitForTimeout(1000);
      got.label = (await copy.innerText()).trim();
      got.clip = await page.evaluate(() => navigator.clipboard.readText().catch((e) => 'ERR ' + e.message));
      console.log('COPY_LABEL', got.label, 'CLIP_LEN', got.clip.length, 'CLIP_HEAD', JSON.stringify(got.clip.slice(0, 200)));
      c.ok(got.label === 'Copied', `Copy label is ${got.label}`);
      c.ok(/GRANT /.test(got.clip), `clipboard has no GRANT text: ${got.clip.slice(0, 120)}`);
    }
    return c.failures;
  },
};
main(spec, import.meta.url);
