// REQ-327 gap: the Permission Required dialog's statement box scrolls (data-permission-box, max-h-56 overflow-y-auto) and the Copy button puts the exact grant text on the clipboard.
// Usage: --app-sp <App service principal client id> [--schema catalog.schema]. Raised with the product's own raisePermissions (as walk311); the walk never sends an access request.
import { checks, main } from './rowwalk.mjs';
import { raiseInPage } from './walk311.mjs';

const TABLES = 16;

export const spec = {
  id: 'REQ-327', title: 'Permission dialog: statement box scrolls and Copy puts every grant on the clipboard', needs: ['app-sp'],
  route: () => '/#/home',
  async steps(page, a) {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(page.url()).origin }).catch(() => {});
    const [cat, sch] = String(a.schema || 'walk_cat.walk_sch').split('.');
    a.sql = Array.from({ length: TABLES }, (_, i) => `GRANT SELECT ON TABLE \`${cat}\`.\`${sch}\`.\`walk_table_${String(i + 1).padStart(2, '0')}\` TO \`${a['app-sp']}\``);
    a.raised = await page.evaluate(async (sqls) => {
      const entry = [...document.querySelectorAll('script[type=module]')].map((s) => s.src).find((s) => /\/assets\/index-[^/]+\.js$/.test(s));
      if (!entry) return 'no entry chunk';
      const mod = await import(entry);
      const fn = Object.values(mod).find((f) => typeof f === 'function' && /explicit/.test(String(f)) && /isArray/.test(String(f)) && f.length <= 3);
      if (!fn) return 'raisePermissions not found in the entry chunk';
      fn([{ principal: 'walk', statements: sqls, why: 'REQ-327 walk' }], {}, { explicit: true });
      return 'raised:' + entry.split('/').pop();
    }, a.sql);
    a.entry = a.raised;
    await page.waitForTimeout(5000);
    // Advanced may be folded when a Request access offer exists: open it so the box is shown.
    const adv = page.locator('[data-permission-advanced]');
    if (await adv.count() && !(await adv.first().evaluate((d) => d.open))) await adv.first().locator('summary').click();
    await page.waitForTimeout(500);
    const box = page.locator('[data-permission-box]').first();
    a.dim = await box.evaluate((e) => ({ sh: e.scrollHeight, ch: e.clientHeight, oy: getComputedStyle(e).overflowY })).catch(() => null);
    if (a.dim) {
      await box.evaluate((e) => { e.scrollTop = e.scrollHeight; });
      a.top = await box.evaluate((e) => e.scrollTop);
    }
    const copy = page.locator('[data-permission-advanced]').getByRole('button', { name: /^Copy$|^Copied$/ }).first();
    await copy.click();
    await page.waitForTimeout(800);
    a.label = (await copy.innerText()).trim();
    a.clip = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => `ERR ${e.message}`);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(String(a.raised).startsWith('raised'), `the dialog could not be raised: ${a.raised}`);
    await c.visible(page.getByRole('dialog'), 'the Permission Required dialog did not open');
    c.ok(!!a.dim, 'no [data-permission-box] in the dialog');
    if (a.dim) {
      c.ok(a.dim.oy === 'auto' || a.dim.oy === 'scroll', `statement box overflow-y is ${a.dim.oy}`);
      c.ok(a.dim.sh > a.dim.ch, `statement box does not overflow (scrollHeight ${a.dim.sh} <= clientHeight ${a.dim.ch})`);
      c.ok(a.dim.ch <= 240, `statement box is not capped (clientHeight ${a.dim.ch})`);
      c.ok(a.top > 0, `statement box did not scroll (scrollTop ${a.top})`);
    }
    c.ok(a.label === 'Copied', `Copy button label after click is "${a.label}", not Copied`);
    const clip = String(a.clip || '');
    c.ok(!clip.startsWith('ERR'), `clipboard unreadable: ${clip.slice(0, 120)}`);
    const missing = (a.sql || []).filter((s) => !clip.includes(s));
    c.ok(missing.length === 0, `clipboard text lacks ${missing.length} of ${(a.sql || []).length} statements (first: ${String(missing[0]).slice(0, 80)}) clip length ${clip.length}`);
    c.ok(!/undefined|\[object/.test(clip), 'clipboard text contains undefined or [object]');
    // the last row of the box is reachable after the scroll
    const last = await page.locator('[data-permission-statements]').last().innerText().catch(() => '');
    c.ok(last.includes('walk_table_16'), 'the last statement (walk_table_16) is not shown in the box');
    console.log(`REQ-327 entry=${a.entry} box=${JSON.stringify(a.dim)} scrollTop=${a.top} label=${a.label} clipLen=${clip.length} statements=${(a.sql || []).length - missing.length}/${(a.sql || []).length}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
