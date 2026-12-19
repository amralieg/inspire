// REQ-1257 gap (the Permission Required dialog, REQ-131): the Copy button puts every GRANT statement on the clipboard, and the statement box scrolls.
// Usage: --schema <catalog.schema> (only names the statements; nothing is granted). Raises the dialog with 12 GRANT statements through the product's own raisePermissions.
import { checks, main } from './rowwalk.mjs';
import { raiseInPage } from './walk311.mjs';

export const spec = {
  id: 'REQ-1257', title: 'Permission Required: Copy puts every GRANT on the clipboard; the statement box scrolls', needs: ['schema'],
  route: () => '/#/home',
  async steps(page, a) {
    const [cat, sch] = String(a.schema).split('.');
    a.sqls = Array.from({ length: 12 }, (_, i) => `GRANT SELECT ON TABLE \`${cat}\`.\`${sch}\`.\`walk_table_${i}\` TO \`walk-principal\``);
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    a.raised = await page.evaluate(async ({ f, sqls }) => {
      const fn = new Function('return ' + f)();
      return fn(sqls);
    }, { f: `async (sqls) => { const entry = [...document.querySelectorAll('script[type=module]')].map((s) => s.src).find((s) => /\\/assets\\/index-[^/]+\\.js$/.test(s)); if (!entry) return 'no entry chunk'; const mod = await import(entry); const fn = Object.values(mod).find((f) => typeof f === 'function' && /explicit/.test(String(f)) && /isArray/.test(String(f)) && f.length <= 3); if (!fn) return 'raisePermissions not found'; fn([{ principal: 'walk', statements: sqls, why: 'REQ-1257 walk' }], {}, { explicit: true }); return 'raised'; }`, sqls: a.sqls });
    a.entry = await page.evaluate(() => [...document.querySelectorAll('script[type=module]')].map((s) => s.src.split('/').pop()).join(','));
    await page.waitForTimeout(3000);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.raised === 'raised', `the dialog could not be raised: ${a.raised}`);
    const dlg = page.getByRole('dialog');
    if (!await c.visible(dlg, 'the Permission Required dialog did not open')) return c.failures;
    const adv = page.locator('[data-permission-advanced] > summary');
    if (await adv.count()) { const open = await page.locator('[data-permission-advanced]').evaluate((e) => e.open); if (!open) await adv.first().click(); }
    const box = page.locator('[data-permission-box]').first();
    await c.visible(box, 'the statement box is not shown under Advanced');
    const m = await box.evaluate((e) => { const cs = getComputedStyle(e); const before = e.scrollTop; e.scrollTop = e.scrollHeight; return { overflowY: cs.overflowY, scrollHeight: e.scrollHeight, clientHeight: e.clientHeight, before, after: e.scrollTop }; }).catch(() => ({}));
    console.log('box', JSON.stringify(m));
    c.ok(['auto', 'scroll'].includes(m.overflowY), `the statement box overflow-y is ${m.overflowY}`);
    c.ok(m.scrollHeight > m.clientHeight, `12 statements fit with no scroll (scrollHeight ${m.scrollHeight}, clientHeight ${m.clientHeight})`);
    c.ok(m.after > m.before, `scrolling the box moved nothing (scrollTop ${m.before} -> ${m.after})`);
    const dbox = await dlg.first().boundingBox(); const vp = page.viewportSize();
    c.ok(dbox && dbox.y >= 0 && dbox.y + dbox.height <= vp.height + 1, `the dialog does not fit the viewport (${JSON.stringify(dbox)} in ${vp.height})`);
    await box.evaluate((e) => { e.scrollTop = 0; });
    await page.evaluate(() => navigator.clipboard.writeText('sentinel-before-copy')).catch(() => {});
    const btn = dlg.getByRole('button', { name: /^copy$/i });
    c.ok(await btn.count() === 1, 'there is not exactly one Copy button');
    await btn.first().click();
    await page.waitForTimeout(800);
    const clip = await page.evaluate(() => navigator.shownClipboard ?? navigator.clipboard.readText()).catch((e) => `ERR ${e.message}`);
    console.log('clipboard', JSON.stringify(String(clip).slice(0, 400)), 'len', String(clip).length);
    c.ok(!/^ERR|sentinel-before-copy/.test(clip), `the clipboard was not written by Copy: ${String(clip).slice(0, 120)}`);
    for (const s of a.sqls) c.ok(String(clip).includes(s), `the clipboard misses: ${s}`);
    c.ok((String(clip).match(/GRANT /g) || []).length === a.sqls.length, `the clipboard has ${(String(clip).match(/GRANT /g) || []).length} GRANT statements, expected ${a.sqls.length}`);
    c.ok(/Copied/.test(await btn.first().innerText().catch(() => '')) || await dlg.getByRole('button', { name: /copied/i }).count() > 0, 'the button did not say Copied');
    console.log('entry', a.entry);
    return c.failures;
  },
};
main(spec, import.meta.url);
