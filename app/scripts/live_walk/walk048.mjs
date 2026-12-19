// REQ-048 gap: the Permission Required dialog's Copy button puts every statement on the clipboard, and the statement box scrolls when the list is long.
// Usage: --app-sp <App service principal client id> --schema <catalog.schema>. The dialog is raised with the product's own raisePermissions (as walk311.mjs) for N real GRANT statements.
// Never presses a send button: nothing leaves the page.
import { checks, main } from './rowwalk.mjs';

const TABLES = 14;

export const spec = {
  id: 'REQ-048', title: 'Permission Required: Copy puts all statements on the clipboard; the statement box scrolls', needs: ['app-sp', 'schema'],
  route: () => '/#/home',
  async steps(page, a) {
    const [cat, sch] = String(a.schema).split('.');
    a.statements = Array.from({ length: TABLES }, (_, i) => `GRANT SELECT ON TABLE \`${cat}\`.\`${sch}\`.\`walk_table_${String(i).padStart(2, '0')}\` TO \`${a['app-sp']}\``);
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(page.url()).origin });
    a.raised = await page.evaluate(async ([stmts]) => {
      const entry = [...document.querySelectorAll('script[type=module]')].map((s) => s.src).find((s) => /\/assets\/index-[^/]+\.js$/.test(s));
      if (!entry) return 'no entry chunk';
      const mod = await import(entry);
      const fn = Object.values(mod).find((f) => typeof f === 'function' && /explicit/.test(String(f)) && /isArray/.test(String(f)) && f.length <= 3);
      if (!fn) return 'raisePermissions not found in the entry chunk';
      fn([{ principal: 'walk', statements: stmts, why: 'REQ-048 walk' }], {}, { explicit: true });
      return 'raised';
    }, [a.statements]);
    await page.waitForTimeout(4000);
    const dlg = page.getByRole('dialog');
    await dlg.locator('[data-permission-advanced] summary').first().click().catch(() => {});
    await page.waitForTimeout(500);
    await dlg.getByRole('button', { name: /^copy$/i }).first().click().catch(() => {});
    await page.waitForTimeout(800);
    a.clip = await page.evaluate(() => navigator.clipboard.readText().catch((e) => `ERR ${e.name}`));
    a.box = await page.locator('[data-permission-box]').first().evaluate((el) => {
      const cs = getComputedStyle(el); const before = el.scrollTop; el.scrollTop = el.scrollHeight;
      return { overflowY: cs.overflowY, maxHeight: cs.maxHeight, clientHeight: el.clientHeight, scrollHeight: el.scrollHeight, scrolled: el.scrollTop > before };
    }).catch(() => null);
    a.label = await page.getByRole('dialog').getByRole('button', { name: /copied|copy/i }).first().innerText().catch(() => '');
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.raised === 'raised', `the dialog could not be raised: ${a.raised}`);
    c.ok(/Permission required/i.test(await page.getByRole('dialog').first().innerText().catch(() => '')), 'the dialog is not titled Permission Required');
    c.ok(typeof a.clip === 'string' && !a.clip.startsWith('ERR'), `the clipboard could not be read: ${a.clip}`);
    const missing = a.statements.filter((s) => !String(a.clip).includes(s));
    c.ok(missing.length === 0, `the clipboard text lacks ${missing.length} of ${a.statements.length} statements`);
    c.ok(a.label === 'Copied', `the button reads "${a.label}", not Copied`);
    c.ok(a.box && a.box.overflowY === 'auto' && a.box.scrollHeight > a.box.clientHeight && a.box.scrolled, `the statement box does not scroll: ${JSON.stringify(a.box)}`);
    console.log(`REQ-048 clipboardChars=${String(a.clip).length} box=${JSON.stringify(a.box)} label=${a.label}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
