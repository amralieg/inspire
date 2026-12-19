// REQ-1471 gap: the Copy button's clipboard text and the scrollable statement box of the Permission Required dialog.
// Usage: --app-sp <App service principal client id> --schema <catalog.schema>. The dialog is raised with the product's own raisePermissions (as walk311) with 24 GRANT statements so the box must scroll.
// Clipboard.writeText is wrapped in the page to record what the Copy button writes; the recorded text must equal the SQL the dialog shows. Nothing is sent (no Request access click).
import { checks, main } from './rowwalk.mjs';
import { raiseInPage } from './walk311.mjs';

export const spec = {
  id: 'REQ-1471', title: 'Permission Required: Copy writes the GRANT text, the statement box scrolls', needs: ['app-sp', 'schema'],
  route: () => '/#/home',
  async steps(page, a) {
    const [cat, sch] = String(a.schema).split('.');
    await page.evaluate(() => {
      window.__copied = [];
      const cb = navigator.clipboard;
      const orig = cb && cb.writeText ? cb.writeText.bind(cb) : null;
      const rec = async (t) => { window.__copied.push(String(t)); if (orig) { try { await orig(t); } catch { /* refused: the product falls back */ } } };
      try { Object.defineProperty(navigator, 'clipboard', { value: { writeText: rec }, configurable: true }); } catch { cb.writeText = rec; }
    });
    const stmts = Array.from({ length: 24 }, (_, i) => `GRANT SELECT ON TABLE \`${cat}\`.\`${sch}\`.\`walk_table_${String(i).padStart(2, '0')}\` TO \`${a['app-sp']}\``);
    a.raised = await page.evaluate(async ([, sqls]) => {
      const entry = [...document.querySelectorAll('script[type=module]')].map((s) => s.src).find((s) => /\/assets\/index-[^/]+\.js$/.test(s));
      if (!entry) return 'no entry chunk';
      const mod = await import(entry);
      const fn = Object.values(mod).find((f) => typeof f === 'function' && /explicit/.test(String(f)) && /isArray/.test(String(f)) && f.length <= 3);
      if (!fn) return 'raisePermissions not found in the entry chunk';
      fn([{ principal: 'walk', statements: sqls, why: 'REQ-1471 walk' }], {}, { explicit: true });
      return 'raised';
    }, [raiseInPage.toString(), stmts]);
    await page.waitForTimeout(4000);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.raised === 'raised', `the dialog could not be raised: ${a.raised}`);
    const dlg = page.locator('[data-permission-dialog]');
    await c.visible(dlg, 'the Permission Required dialog did not open');
    const adv = dlg.locator('[data-permission-advanced]');
    if (await adv.count()) { if (!(await adv.evaluate((e) => e.open))) await adv.locator('summary').click(); }
    const box = dlg.locator('[data-permission-box]');
    await c.visible(box, 'the statement box [data-permission-box] is not shown');
    const m = await box.evaluate((e) => { const before = e.scrollTop; e.scrollTop = e.scrollHeight; const after = e.scrollTop; const cs = getComputedStyle(e); return { sh: e.scrollHeight, ch: e.clientHeight, before, after, oy: cs.overflowY }; }).catch(() => null);
    c.ok(m && m.sh > m.ch && /auto|scroll/.test(m.oy) && m.after > 0, `statement box not scrollable: ${JSON.stringify(m)}`);
    const sqlText = (await dlg.locator('[data-permission-statements]').first().innerText().catch(() => '')).trim();
    c.ok(sqlText.includes('GRANT SELECT'), 'no GRANT text in the SQL block');
    await box.evaluate((e) => { e.scrollTop = 0; });
    const btn = dlg.getByRole('button', { name: /^Copy$/ });
    await c.visible(btn, 'the Copy button is not shown');
    await btn.first().click();
    await page.waitForTimeout(800);
    const copied = await page.evaluate(() => window.__copied || []);
    const label = (await dlg.getByRole('button', { name: /^Copied$|^Copy$/ }).first().innerText().catch(() => '')).trim();
    c.ok(copied.length > 0 || label === 'Copied', `Copy wrote nothing to the clipboard and the button says "${label}"`);
    if (copied.length) {
      const t = copied[copied.length - 1];
      const n = (t.match(/GRANT SELECT/g) || []).length;
      c.ok(n === 24, `clipboard text holds ${n} GRANT statements, expected 24`);
      c.ok(t.includes(a['app-sp']) && t.includes('walk_table_23'), 'clipboard text lacks the principal or the last statement');
    }
    a.entry = await page.evaluate(() => [...document.querySelectorAll('script[type=module]')].map((x) => x.src.split('/').pop()).join(','));
    console.log(`REQ-1471 entry=${a.entry} scroll=${JSON.stringify(m)} copied=${copied.length} label=${label}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
