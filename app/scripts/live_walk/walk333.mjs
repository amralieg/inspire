// REQ-333: the Permission Required dialog's statement box scrolls when the grant list is long, and Copy puts exactly the statements on the clipboard.
// Usage: --app-sp <App service principal client id> --schema <catalog.schema>. The dialog is raised with the product's own raisePermissions (as walk311) for 40 grants.
import { checks, main } from './rowwalk.mjs';

let seen = {};
export const spec = {
  id: 'REQ-333', title: 'Permission Required: statement box scrolls and Copy puts the statements on the clipboard', needs: ['app-sp', 'schema'],
  route: () => '/#/home',
  async steps(page, a) {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    const [cat, sch] = String(a.schema).split('.');
    const sqls = Array.from({ length: 40 }, (_, i) => `GRANT SELECT ON TABLE \`${cat}\`.\`${sch}\`.\`walk_table_${i}\` TO \`${a['app-sp']}\``);
    seen.sqls = sqls;
    seen.raised = await page.evaluate(async (list) => {
      const entry = [...document.querySelectorAll('script[type=module]')].map((s) => s.src).find((s) => /\/assets\/index-[^/]+\.js$/.test(s));
      if (!entry) return 'no entry chunk';
      const mod = await import(entry);
      const fn = Object.values(mod).find((f) => typeof f === 'function' && /explicit/.test(String(f)) && /isArray/.test(String(f)) && f.length <= 3);
      if (!fn) return 'raisePermissions not found in the entry chunk';
      fn([{ principal: 'walk', statements: list, why: 'REQ-333 walk' }], {}, { explicit: true });
      return 'raised';
    }, sqls);
    await page.waitForTimeout(6000);
    const adv = page.locator('[data-permission-advanced]');
    if (await adv.count() && !(await adv.evaluate((e) => e.open))) await adv.locator('summary').click();
    await page.waitForTimeout(500);
    const box = page.locator('[data-permission-box]').first();
    seen.box = await box.evaluate((e) => ({ sh: e.scrollHeight, ch: e.clientHeight, oy: getComputedStyle(e).overflowY })).catch(() => null);
    if (seen.box) {
      await box.evaluate((e) => { e.scrollTop = e.scrollHeight; });
      seen.scrollTop = await box.evaluate((e) => e.scrollTop);
      await box.evaluate((e) => { e.scrollTop = 0; });
    }
    await page.getByRole('dialog').getByRole('button', { name: /^Copy$/ }).first().click();
    await page.waitForTimeout(800);
    seen.label = await page.getByRole('dialog').getByRole('button', { name: /^Copied$/ }).count();
    seen.clip = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => `ERR ${e.message}`);
    console.log('REQ-333 box', JSON.stringify(seen.box), 'scrollTop', seen.scrollTop, 'copied-label', seen.label, 'clip-lines', String(seen.clip).split('\n').length);
  },
  async expect(page) {
    const c = checks();
    c.ok(seen.raised === 'raised', `the dialog could not be raised: ${seen.raised}`);
    await c.visible(page.getByRole('dialog'), 'the Permission Required dialog did not open');
    c.ok(!!seen.box, 'the statement box [data-permission-box] is missing');
    if (seen.box) {
      c.ok(seen.box.oy === 'auto' || seen.box.oy === 'scroll', `the box does not scroll (overflow-y ${seen.box.oy})`);
      c.ok(seen.box.sh > seen.box.ch, `the box does not overflow with 40 grants (scrollHeight ${seen.box.sh}, clientHeight ${seen.box.ch})`);
      c.ok(seen.scrollTop > 0, 'the box did not scroll when scrolled');
    }
    c.ok(seen.label === 1, 'the Copy button did not change to Copied');
    const want = seen.sqls.map((s) => `${s};`).join('\n');
    c.ok(seen.clip === want, `the clipboard text is not the statements: got ${String(seen.clip).slice(0, 120)} (${String(seen.clip).length} chars, want ${want.length})`);
    return c.failures;
  },
};
main(spec, import.meta.url);
