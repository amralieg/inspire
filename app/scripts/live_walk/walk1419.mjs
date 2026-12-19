// REQ-1419: the Permission Required dialog's Copy button puts exactly the SQL statements on the clipboard, and the statement box scrolls when the list is long.
// Usage: --app-sp <App service principal client id>. The dialog is raised with the product's own raisePermissions (as walk311) for 14 GRANT statements; nothing is sent to anyone.
import { checks, main } from './rowwalk.mjs';
import { raiseInPage } from './walk311.mjs';

const COUNT = 14;
const statements = (sp) => Array.from({ length: COUNT }, (_, i) => `GRANT USE SCHEMA ON SCHEMA \`walk_cat\`.\`walk_s${String(i).padStart(2, '0')}\` TO \`${sp}\``);

export const spec = {
  id: 'REQ-1419', title: 'Permission dialog: Copy button clipboard text and scrollable statement box', needs: ['app-sp'],
  route: () => '/#/home',
  async steps(page, a) {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(page.url()).origin }).catch(() => {});
    a.served = await page.evaluate(() => [...document.querySelectorAll('script[type=module]')].map((x) => x.src.split('/').pop()).join(','));
    a.want = statements(a['app-sp']).map((s) => `${s};`).join('\n');
    a.raised = await page.evaluate(async (list) => {
      const entry = [...document.querySelectorAll('script[type=module]')].map((s) => s.src).find((s) => /\/assets\/index-[^/]+\.js$/.test(s));
      if (!entry) return 'no entry chunk';
      const mod = await import(entry);
      const fn = Object.values(mod).find((f) => typeof f === 'function' && /explicit/.test(String(f)) && /isArray/.test(String(f)) && f.length <= 3);
      if (!fn) return 'raisePermissions not found in the entry chunk';
      fn([{ principal: 'walk', statements: list, why: 'REQ-1419 walk' }], {}, { explicit: true });
      return 'raised';
    }, statements(a['app-sp']));
    await page.waitForTimeout(5000);
    const dlg = page.getByRole('dialog').first();
    const adv = dlg.locator('[data-permission-advanced]');
    if (await adv.count() && !(await adv.evaluate((d) => d.open))) await adv.locator('summary').click();
    await page.waitForTimeout(500);
    const box = dlg.locator('[data-permission-box]');
    a.boxInfo = await box.evaluate((el) => {
      const before = el.scrollTop; el.scrollTop = el.scrollHeight;
      return { client: el.clientHeight, scroll: el.scrollHeight, overflowY: getComputedStyle(el).overflowY, moved: el.scrollTop > before };
    }).catch(() => null);
    await dlg.getByRole('button', { name: /^copy$/i }).first().click();
    await page.waitForTimeout(700);
    a.clip = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => `READ-FAILED ${e.message}`);
    a.label = await dlg.getByRole('button', { name: /^copied$/i }).count();
    a.pre = await dlg.locator('[data-permission-statements]').first().innerText().catch(() => '');
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.raised === 'raised', `the dialog could not be raised: ${a.raised}`);
    await c.visible(page.getByRole('dialog'), 'the Permission Required dialog did not open');
    c.ok(!!a.boxInfo, 'the statement box [data-permission-box] is missing');
    if (a.boxInfo) {
      c.ok(a.boxInfo.overflowY === 'auto' || a.boxInfo.overflowY === 'scroll', `statement box overflow-y is ${a.boxInfo.overflowY}`);
      c.ok(a.boxInfo.scroll > a.boxInfo.client, `the box does not overflow (client ${a.boxInfo.client}, scroll ${a.boxInfo.scroll})`);
      c.ok(a.boxInfo.moved, 'the statement box did not scroll');
    }
    c.ok(a.clip === a.want, `clipboard text differs from the statements (got ${String(a.clip).slice(0, 120)}...)`);
    c.ok(a.pre.trim() === a.want, 'the SQL shown in the dialog differs from the statements asked for');
    c.ok(a.label > 0, 'the Copy button did not read Copied after the click');
    console.log(`REQ-1419 served=${a.served}`);
    console.log(`REQ-1419 box=${JSON.stringify(a.boxInfo)} clipLines=${String(a.clip).split('\n').length} copied=${a.label}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
