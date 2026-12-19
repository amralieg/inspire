// REQ-288 gap (v288): the Permission Required dialog's Copy button puts the statements on the clipboard, and the statement box scrolls.
// Read-only: opens Launch, ticks a catalog the App cannot read (or uses the partial-catalog button), never starts a run.
// Usage: [--catalog C (a catalog go/inspire cannot read; default: the first one the page flags)]
import { checks, main } from './rowwalk.mjs';
export const spec = {
  id: 'REQ-288', title: 'Permission dialog: Copy puts the SQL on the clipboard, statement box scrolls', needs: [],
  route: () => '/#/launch',
  async steps(page, a) {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    const settle = (ms) => page.waitForTimeout(ms);
    console.log('ASSETS', (await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()))).join(' '));
    await page.getByText(/^Loading your catalogs/).waitFor({ state: 'hidden', timeout: 120000 }).catch(() => {});
    await settle(3000);
    // v288r4: the catalog list renders after the loading text; wait for a checkbox or the partial-grant button before reading it.
    await page.locator('div:has(> div > span:text-is("Catalogs")) [role=checkbox], div:has(> div > span:text-is("Catalogs")) input[type=checkbox], button:has-text("Show the missing grant")').first().waitFor({ state: 'attached', timeout: 90000 }).catch(() => {});
    await settle(1500);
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
    const dlg = page.locator('[data-permission-dialog]').first();
    if (await dlg.count()) {
      const adv = dlg.locator('[data-permission-advanced]');
      if (!(await adv.evaluate((d) => d.open).catch(() => true))) await adv.locator('summary').click().catch(() => {});
      await settle(800);
      a.shown = (await dlg.locator('[data-permission-statements]').allInnerTexts()).join('\n');
      a.box = await dlg.locator('[data-permission-box]').first().evaluate((el) => {
        const s = getComputedStyle(el); const before = el.scrollTop; el.scrollTop = el.scrollHeight;
        const r = { overflowY: s.overflowY, maxHeight: s.maxHeight, clientHeight: el.clientHeight, scrollHeight: el.scrollHeight, scrolled: el.scrollTop > before }; el.scrollTop = before; return r;
      }).catch(() => null);
      await dlg.getByRole('button', { name: 'Copy', exact: true }).first().click();
      await settle(800);
      a.label = await dlg.getByRole('button', { name: /^(Copied|Copy)$/ }).first().innerText().catch(() => '');
      a.clip = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => `ERR ${e.message}`);
    }
  },
  async expect(page, a) {
    const c = checks();
    c.ok(await page.locator('[data-permission-dialog]').count() === 1, 'expected exactly one Permission Required dialog');
    console.log('LABEL', a.label, 'CLIP_LEN', (a.clip || '').length, 'SHOWN_LEN', (a.shown || '').length, 'BOX', JSON.stringify(a.box));
    console.log('CLIP_HEAD', (a.clip || '').replace(/\s+/g, ' ').slice(0, 200));
    c.ok(a.label === 'Copied', `Copy button label after click: ${a.label}`);
    c.ok(/GRANT /i.test(a.clip || ''), 'clipboard holds no GRANT statement');
    const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const stmts = norm(a.shown).split(/(?<=;)\s*/).filter(Boolean);
    c.ok(stmts.length > 0 && stmts.every((s) => norm(a.clip).includes(s.replace(/;$/, ''))), 'clipboard text does not contain every statement shown in the box');
    c.ok(a.box && /auto|scroll/.test(a.box.overflowY) && a.box.maxHeight !== 'none', `statement box is not a scroll box: ${JSON.stringify(a.box)}`);
    if (a.box && a.box.scrollHeight > a.box.clientHeight) c.ok(a.box.scrolled, 'statement box overflows but did not scroll');
    return c.failures;
  },
};
main(spec, import.meta.url);
