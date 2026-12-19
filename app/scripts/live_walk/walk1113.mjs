// REQ-1113 live row: the Permission Required dialog's Copy button puts exactly the GRANT statements on the clipboard, and the statement box is bounded and scrolls.
// Usage (submit_walk.py): walk1113.mjs v1113s -- --app-sp <App service principal client id> --schema <catalog.schema>
// The dialog is opened with the product's own raisePermissions (walk311.mjs) for several real GRANT statements, enough to overflow the box.
import { checks, main } from './rowwalk.mjs';

export const spec = {
  id: 'REQ-1113', title: 'Permission Required: Copy puts the GRANT text on the clipboard; the statement box scrolls', needs: ['app-sp', 'schema'],
  route: () => '/#/home',
  async steps(page, a) {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    const [cat, sch] = String(a.schema).split('.');
    const sqls = [`GRANT USE CATALOG ON CATALOG \`${cat}\` TO \`${a['app-sp']}\``, `GRANT USE SCHEMA ON SCHEMA \`${cat}\`.\`${sch}\` TO \`${a['app-sp']}\``];
    for (let i = 1; i <= 14; i++) sqls.push(`GRANT SELECT ON TABLE \`${cat}\`.\`${sch}\`.\`walk_table_${i}\` TO \`${a['app-sp']}\``);
    a.expected = sqls.map((s) => `${s};`).join('\n');
    a.raised = await page.evaluate(async (list) => {
      const entry = [...document.querySelectorAll('script[type=module]')].map((s) => s.src).find((s) => /\/assets\/index-[^/]+\.js$/.test(s));
      if (!entry) return 'no entry chunk';
      const mod = await import(entry);
      const fn = Object.values(mod).find((f) => typeof f === 'function' && /explicit/.test(String(f)) && /isArray/.test(String(f)) && f.length <= 3);
      if (!fn) return 'raisePermissions not found in the entry chunk';
      fn([{ principal: 'walk', statements: list, why: 'REQ-1113 walk' }], {}, { explicit: true });
      return 'raised';
    }, sqls);
    await page.waitForTimeout(4000);
    const adv = page.locator('[data-permission-advanced]');
    if (await adv.count() && !(await adv.evaluate((e) => e.open))) await adv.locator('summary').click();
    await page.waitForTimeout(500);
    a.box = await page.locator('[data-permission-box]').first().evaluate((e) => {
      const before = e.scrollTop; e.scrollTop = 120; const moved = e.scrollTop; e.scrollTop = 0;
      return { client: e.clientHeight, scroll: e.scrollHeight, overflowY: getComputedStyle(e).overflowY, moved, before };
    }).catch((err) => ({ error: String(err.message).slice(0, 120) }));
    await page.getByRole('dialog').getByRole('button', { name: /^Copy$/ }).first().click();
    await page.waitForTimeout(800);
    a.label = await page.getByRole('dialog').getByRole('button', { name: /^(Copied|Copy)$/ }).first().innerText().catch(() => '');
    a.clip = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => `readText failed: ${String(e.message).slice(0, 100)}`);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.raised === 'raised', `the dialog could not be raised: ${a.raised}`);
    await c.visible(page.getByRole('dialog'), 'the Permission Required dialog did not open');
    c.ok(!a.box?.error, `statement box not found: ${a.box?.error}`);
    c.ok(['auto', 'scroll'].includes(a.box?.overflowY), `statement box overflow-y is ${a.box?.overflowY}`);
    c.ok(a.box?.scroll > a.box?.client, `statement box does not overflow (client ${a.box?.client}, scroll ${a.box?.scroll}): nothing to scroll`);
    c.ok(a.box?.client <= 260, `statement box is not bounded (client height ${a.box?.client}px)`);
    c.ok(a.box?.moved > 0, `statement box did not scroll (scrollTop stayed ${a.box?.moved})`);
    c.ok(a.label === 'Copied', `the Copy button label is "${a.label}", not Copied`);
    c.ok(a.clip === a.expected, `clipboard text differs from the GRANT statements: got ${JSON.stringify(String(a.clip).slice(0, 160))} (${String(a.clip).length} chars, expected ${a.expected.length})`);
    console.log(`REQ-1113 box=${JSON.stringify(a.box)} label=${a.label} clipChars=${String(a.clip).length}/${a.expected.length}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
