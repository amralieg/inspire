// REQ-1376: the Permission Required dialog's Copy button puts every GRANT statement on the clipboard, and the statement box scrolls when the list is long.
// The dialog is opened with the product's own raisePermissions (served entry chunk) for 14 real-looking GRANT statements, so the box must overflow.
// Usage: --schema <catalog.schema> --app-sp <App service principal client id>. Nothing is sent to anyone: the walk only presses Advanced and Copy.
import { checks, main } from './rowwalk.mjs';

export async function raiseMany(statements) {
  const entry = [...document.querySelectorAll('script[type=module]')].map((s) => s.src).find((s) => /\/assets\/index-[^/]+\.js$/.test(s));
  if (!entry) return 'no entry chunk';
  const mod = await import(entry);
  const fn = Object.values(mod).find((f) => typeof f === 'function' && /explicit/.test(String(f)) && /isArray/.test(String(f)) && f.length <= 3);
  if (!fn) return 'raisePermissions not found in the entry chunk';
  fn([{ principal: 'walk', statements, why: 'REQ-1376 walk' }], {}, { explicit: true });
  return 'raised';
}

export const spec = {
  id: 'REQ-1376', title: 'Permission Required: Copy puts every statement on the clipboard; the statement box scrolls', needs: ['app-sp', 'schema'],
  route: () => '/#/home',
  async steps(page, a) {
    const [cat, sch] = String(a.schema).split('.');
    a.statements = [`GRANT USE CATALOG ON CATALOG \`${cat}\` TO \`${a['app-sp']}\``, `GRANT USE SCHEMA ON SCHEMA \`${cat}\`.\`${sch}\` TO \`${a['app-sp']}\``,
      ...Array.from({ length: 12 }, (_, i) => `GRANT SELECT ON TABLE \`${cat}\`.\`${sch}\`.\`walk_table_${String(i + 1).padStart(2, '0')}\` TO \`${a['app-sp']}\``)];
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(page.url()).origin });
    a.raised = await page.evaluate(raiseMany, a.statements);
    await page.waitForTimeout(4000);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.raised === 'raised', `the dialog could not be raised: ${a.raised}`);
    const dlg = page.getByRole('dialog');
    await c.visible(dlg, 'the Permission Required dialog did not open');
    const adv = dlg.locator('[data-permission-advanced]');
    if (await adv.count() && !(await adv.evaluate((d) => d.open))) await adv.locator(':scope > summary').click();
    const box = dlg.locator('[data-permission-box]');
    await c.visible(box, 'the statement box is not shown under Advanced');
    const m = await box.evaluate((el) => { const s = getComputedStyle(el); const before = el.scrollTop; el.scrollTop = el.scrollHeight; const after = el.scrollTop; el.scrollTop = 0;
      return { overflowY: s.overflowY, clientHeight: el.clientHeight, scrollHeight: el.scrollHeight, scrolled: after - before }; }).catch(() => ({}));
    console.log(`REQ-1376 box ${JSON.stringify(m)}`);
    c.ok(m.overflowY === 'auto' || m.overflowY === 'scroll', `statement box overflow-y is ${m.overflowY}, not scrollable`);
    c.ok(m.scrollHeight > m.clientHeight, `14 statements do not overflow the box (scrollHeight ${m.scrollHeight} <= clientHeight ${m.clientHeight})`);
    c.ok(m.scrolled > 0, 'the statement box did not scroll when scrollTop was set');
    const dBox = await dlg.first().boundingBox(); const vp = page.viewportSize();
    c.ok(dBox && dBox.y >= 0 && dBox.y + dBox.height <= vp.height + 1, `the dialog does not fit the ${vp.width}x${vp.height} viewport (${JSON.stringify(dBox)})`);
    const expected = a.statements.map((s) => `${s};`).join('\n');
    await page.evaluate(() => navigator.clipboard.writeText('walk-sentinel'));
    await dlg.getByRole('button', { name: 'Copy', exact: true }).click();
    await page.waitForTimeout(800);
    const label = await dlg.getByRole('button', { name: /^Copied$/ }).count();
    const clip = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => `read failed: ${e.message}`);
    console.log(`REQ-1376 clipboard length ${clip.length} lines ${clip.split('\n').length} expected ${expected.length}; label Copied buttons=${label}`);
    c.ok(clip === expected, `the clipboard text differs from the 14 statements (got ${JSON.stringify(clip.slice(0, 120))}...)`);
    c.ok(label > 0, 'the button did not change to Copied');
    await box.evaluate((el) => { el.scrollTop = 0; });
    return c.failures;
  },
};
main(spec, import.meta.url);
