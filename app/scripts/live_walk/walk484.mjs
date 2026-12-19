// REQ-484 gap: the permission dialog's Copy button puts the statements on the clipboard and the statement box scrolls when the list is long.
// Usage: --app-sp <App service principal client id> --schema <catalog.schema>. Raises the dialog with the product's own raisePermissions (as walk311), many GRANTs so the box overflows.
import { checks, main } from './rowwalk.mjs';

export async function raiseMany(sqls) {
  const entry = [...document.querySelectorAll('script[type=module]')].map((s) => s.src).find((s) => /\/assets\/index-[^/]+\.js$/.test(s));
  if (!entry) return 'no entry chunk';
  const mod = await import(entry);
  const fn = Object.values(mod).find((f) => typeof f === 'function' && /explicit/.test(String(f)) && /isArray/.test(String(f)) && f.length <= 3);
  if (!fn) return 'raisePermissions not found in the entry chunk';
  fn([{ principal: 'walk', statements: sqls, why: 'REQ-484 walk' }], {}, { explicit: true });
  return 'raised';
}

export const spec = {
  id: 'REQ-484', title: 'Permission dialog: Copy button clipboard text and scrollable statement box', needs: ['app-sp', 'schema'],
  route: () => '/#/home',
  async steps(page, a) {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    const [cat, sch] = String(a.schema).split('.');
    const sqls = [];
    for (let i = 1; i <= 14; i++) sqls.push(`GRANT SELECT ON TABLE \`${cat}\`.\`${sch}\`.\`walk_table_${i}\` TO \`${a['app-sp']}\``);
    sqls.unshift(`GRANT USE SCHEMA ON SCHEMA \`${cat}\`.\`${sch}\` TO \`${a['app-sp']}\``);
    a.sqls = sqls;
    a.raised = await page.evaluate(raiseMany, sqls);
    await page.waitForTimeout(4000);
    const dlg = page.getByRole('dialog').first();
    const adv = dlg.locator('[data-permission-advanced]');
    if (await adv.count()) { const open = await adv.evaluate((e) => e.open); if (!open) await adv.locator('summary').click(); }
    await page.waitForTimeout(500);
    a.box = await dlg.locator('[data-permission-box]').first().evaluate((e) => ({ sh: e.scrollHeight, ch: e.clientHeight, oy: getComputedStyle(e).overflowY })).catch(() => null);
    if (a.box) { await dlg.locator('[data-permission-box]').first().evaluate((e) => { e.scrollTop = e.scrollHeight; }); a.scrolled = await dlg.locator('[data-permission-box]').first().evaluate((e) => e.scrollTop); }
    await dlg.getByRole('button', { name: /^Copy$/ }).first().click();
    await page.waitForTimeout(800);
    a.after = await dlg.getByRole('button', { name: /^Copied$/ }).count();
    a.clip = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => `ERR ${e.message}`);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.raised === 'raised', `the dialog could not be raised: ${a.raised}`);
    c.ok(a.box && (a.box.oy === 'auto' || a.box.oy === 'scroll'), `statement box is not scrollable: ${JSON.stringify(a.box)}`);
    c.ok(a.box && a.box.sh > a.box.ch && a.scrolled > 0, `statement box did not overflow/scroll with ${a.sqls.length} statements: ${JSON.stringify(a.box)} scrolled=${a.scrolled}`);
    c.ok(a.after > 0, 'the Copy button did not change to Copied');
    const clip = String(a.clip || '');
    c.ok(a.sqls.every((s) => clip.includes(s)), `clipboard text lacks statements (len ${clip.length}): ${clip.slice(0, 120)}`);
    console.log(`REQ-484 box=${JSON.stringify(a.box)} scrolled=${a.scrolled} clipLen=${clip.length} copied=${a.after}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
