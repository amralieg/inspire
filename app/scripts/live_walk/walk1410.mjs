// REQ-1410 gap: the Permission Required dialog's Copy button puts the statements on the clipboard, and the statement box scrolls when there are many.
// The dialog is opened with the product's own raisePermissions (served entry chunk) for 40 GRANT statements; no request is sent.
import { checks, main } from './rowwalk.mjs';

const N = 40;
const stmts = Array.from({ length: N }, (_, i) => `GRANT SELECT ON TABLE \`walkcat\`.\`walksch\`.\`t${String(i).padStart(2, '0')}\` TO \`walk-principal\``);

export const spec = {
  id: 'REQ-1410', title: 'Permission dialog: Copy puts every statement on the clipboard; the statement box scrolls', needs: [], expectedBad: ['403 GET /api/inspire/run-figures'],
  route: () => '/#/home',
  async steps(page, a) {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    a.raised = await page.evaluate(async (list) => {
      const entry = [...document.querySelectorAll('script[type=module]')].map((s) => s.src).find((s) => /\/assets\/index-[^/]+\.js$/.test(s));
      if (!entry) return 'no entry chunk';
      const mod = await import(entry);
      const fn = Object.values(mod).find((f) => typeof f === 'function' && /explicit/.test(String(f)) && /isArray/.test(String(f)) && f.length <= 3);
      if (!fn) return 'raisePermissions not found';
      fn([{ principal: 'walk', statements: list, why: 'REQ-1410 walk' }], {}, { explicit: true });
      return 'raised';
    }, stmts);
    await page.waitForTimeout(5000);
    const dlg = page.getByRole('dialog');
    await dlg.first().waitFor({ state: 'visible', timeout: 15000 });
    const adv = page.locator('[data-permission-advanced]');
    if (await adv.count()) { const open = await adv.first().evaluate((d) => d.open); if (!open) await adv.first().locator('summary').click(); }
    await page.waitForTimeout(500);
    a.box = await page.locator('[data-permission-box]').first().evaluate((el) => {
      const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
      const before = el.scrollTop; el.scrollTop = el.scrollHeight; const after = el.scrollTop; el.scrollTop = 0;
      return { overflowY: cs.overflowY, maxHeight: cs.maxHeight, clientHeight: el.clientHeight, scrollHeight: el.scrollHeight, scrolled: after > before, bottom: r.bottom, vh: innerHeight };
    }).catch((e) => ({ err: String(e.message).slice(0, 100) }));
    a.pre = await page.locator('[data-permission-statements]').first().innerText().catch(() => '');
    await page.evaluate(() => navigator.clipboard.writeText('SENTINEL')).catch(() => {});
    await dlg.getByRole('button', { name: /^copy$/i }).first().click();
    await page.waitForTimeout(800);
    a.label = await dlg.getByRole('button', { name: /^copied$/i }).count();
    a.clip = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => 'READ-ERR ' + String(e.message).slice(0, 80));
    await page.locator('[data-permission-box]').first().evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await page.waitForTimeout(300);
    a.entry = await page.evaluate(() => [...document.querySelectorAll('script[type=module]')].map((x) => x.src.split('/').pop()).find((n) => /^index-.*\.js$/.test(n)) || 'none');
    a.rf = await page.evaluate(async () => { const r = await fetch('/api/inspire/run-figures?inspire_database=amr_ali_cat_02.nosuch_walk_schema&warehouse_id=7c313dcbcd3119c1&session_id=1'); return r.status; }).catch((e) => 'ERR');
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.raised === 'raised', `dialog not raised: ${a.raised}`);
    const b = a.box || {};
    c.ok(b.overflowY === 'auto' || b.overflowY === 'scroll', `statement box overflow-y is ${b.overflowY}`);
    c.ok(b.scrollHeight > b.clientHeight, `statement box does not overflow with ${N} statements (scrollHeight ${b.scrollHeight}, clientHeight ${b.clientHeight})`);
    c.ok(b.scrolled, 'statement box did not scroll');
    c.ok(b.bottom <= b.vh, `statement box bottom ${b.bottom} is below the viewport ${b.vh}`);
    c.ok(a.label > 0, 'Copy button did not change to Copied');
    c.ok(a.clip !== 'SENTINEL' && !String(a.clip).startsWith('READ-ERR'), `clipboard not written: ${String(a.clip).slice(0, 80)}`);
    const missing = stmts.filter((s) => !String(a.clip).includes(s.replace(/`/g, '')) && !String(a.clip).includes(s));
    c.ok(missing.length === 0, `clipboard lacks ${missing.length} of ${N} statements; first: ${missing[0]}`);
    c.ok(a.rf !== 500 && a.rf !== 'ERR' && a.rf < 500, `run-figures on a fresh install answered ${a.rf}`);
    console.log(`REQ-1410 entry=${a.entry} run-figures=${a.rf}`);
    console.log(`REQ-1410 box=${JSON.stringify(b)} clipLen=${String(a.clip).length} label=${a.label}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
