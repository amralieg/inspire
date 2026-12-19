// REQ-118 gap walk: the Permission Required dialog's Copy button puts exactly the GRANT statements on the clipboard,
// and the statement box scrolls (a long list stays inside the dialog). Usage: --app-sp <client id> --schema <catalog.schema>
// The dialog is raised with the product's own raisePermissions (served entry chunk) for 30 real-shaped GRANTs; nothing is sent to anyone.
import { checks, main } from './rowwalk.mjs';

export const N = 30;
const grants = (a) => {
  const [cat, sch] = String(a.schema).split('.');
  return Array.from({ length: N }, (_, i) => `GRANT SELECT ON TABLE \`${cat}\`.\`${sch}\`.\`t${String(i).padStart(2, '0')}\` TO \`${a['app-sp']}\``);
};

// Runs in the page: raises the dialog for the given statements.
async function raiseMany(statements) {
  const entry = [...document.querySelectorAll('script[type=module]')].map((s) => s.src).find((s) => /\/assets\/index-[^/]+\.js$/.test(s));
  if (!entry) return 'no entry chunk';
  const mod = await import(entry);
  const fn = Object.values(mod).find((f) => typeof f === 'function' && /explicit/.test(String(f)) && /isArray/.test(String(f)) && f.length <= 3);
  if (!fn) return 'raisePermissions not found in the entry chunk';
  fn([{ principal: 'walk', statements, why: 'REQ-118 walk' }], {}, { explicit: true });
  return 'raised';
}

export const spec = {
  id: 'REQ-118', title: 'Permission dialog: Copy puts the GRANT text on the clipboard; the statement box scrolls', needs: ['app-sp', 'schema'],
  route: () => '/#/home',
  async steps(page, a) {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(page.url()).origin }).catch(() => {});
    a.want = grants(a).map((s) => `${s};`).join('\n');
    a.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    a.raised = await page.evaluate(raiseMany, grants(a));
    await page.waitForTimeout(5000);
    const dlg = page.getByRole('dialog').first();
    const adv = dlg.locator('[data-permission-advanced]');
    if (await adv.count() && !(await adv.evaluate((e) => e.open))) await adv.locator('summary').click();
    await page.waitForTimeout(500);
    const box = dlg.locator('[data-permission-box]');
    a.box = await box.evaluate((e) => ({ overflowY: getComputedStyle(e).overflowY, clientHeight: e.clientHeight, scrollHeight: e.scrollHeight, top0: e.scrollTop })).catch(() => null);
    if (a.box) {
      await box.evaluate((e) => { e.scrollTop = e.scrollHeight; });
      a.box.scrolledTo = await box.evaluate((e) => e.scrollTop);
      a.box.dialogFits = await dlg.evaluate((e) => { const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= window.innerHeight; });
      await box.evaluate((e) => { e.scrollTop = 0; });
    }
    a.preText = await dlg.locator('[data-permission-statements]').first().innerText().catch(() => '');
    await dlg.getByRole('button', { name: 'Copy', exact: true }).click();
    await page.waitForTimeout(800);
    a.copiedLabel = await dlg.getByRole('button', { name: 'Copied' }).count();
    a.clip = await page.evaluate(() => navigator.clipboard.readText().catch((e) => 'ERR ' + e.message));
    console.log('REQ-118 facts', JSON.stringify({ viewport: page.viewportSize(), box: a.box, copiedLabel: a.copiedLabel, clipLines: a.clip.split('\n').length, assets: a.assets }));
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.raised === 'raised', `the dialog could not be raised: ${a.raised}`);
    await c.visible(page.getByRole('dialog'), 'the Permission Required dialog did not open');
    c.ok(!!a.box, 'no [data-permission-box] statement box');
    if (a.box) {
      c.ok(['auto', 'scroll'].includes(a.box.overflowY), `statement box is not scrollable (overflow-y ${a.box.overflowY})`);
      c.ok(a.box.scrollHeight > a.box.clientHeight, `box did not overflow with ${N} statements (${a.box.scrollHeight} <= ${a.box.clientHeight})`);
      c.ok(a.box.scrolledTo > 0, 'box did not scroll');
      c.ok(a.box.dialogFits, 'dialog does not fit the viewport');
    }
    c.ok(a.copiedLabel > 0, 'the Copy button did not change to Copied');
    c.ok(a.clip === a.want, `clipboard text differs from the GRANT statements (got ${String(a.clip).slice(0, 120)})`);
    c.ok(String(a.clip).split('\n').every((l) => /^GRANT .*;$/.test(l)), 'clipboard holds a line that is not a GRANT statement');
    c.ok(!/[<>]|Rebuild|Try again/.test(String(a.clip)), 'clipboard holds markup or prose');
    return c.failures;
  },
};
main(spec, import.meta.url);
