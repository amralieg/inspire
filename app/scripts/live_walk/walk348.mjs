// REQ-348 gap: the Permission Required dialog's Copy button puts the exact SQL on the clipboard, and the statement box scrolls.
// Opens the dialog with the product's own raisePermissions (served entry chunk) for N real-shaped GRANT statements, then: reads the box style and
// scroll, scrolls it to the end, presses Copy, reads navigator.clipboard and compares it with the statements. Sends nothing (no Request access press).
import { checks, main } from './rowwalk.mjs';
import { raiseInPage } from './walk311.mjs';

const N = 30;
const statements = (cat, sch) => Array.from({ length: N }, (_, i) => `GRANT SELECT ON TABLE \`${cat}\`.\`${sch}\`.\`t${String(i).padStart(2, '0')}\` TO \`walk-principal\``);
const raiseMany = (stmts) => `(${raiseInPage.toString().replace('fn([{ principal: \'walk\', statements: [sql], why: \'REQ-311 walk\' }], {}, { explicit: true })', `fn([{ principal: 'walk', statements: ${JSON.stringify(stmts)}, why: 'REQ-348 walk' }], {}, { explicit: true })`)})`;

export const spec = {
  id: 'REQ-348', title: 'Permission Required: Copy puts the exact SQL on the clipboard; the statement box scrolls', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(page.url()).origin }).catch(() => {});
    a.stmts = statements('walk_cat', 'walk_schema');
    a.assets = await page.evaluate(() => [...document.querySelectorAll('script[src],link[rel=stylesheet]')].map((e) => (e.src || e.href).split('/').pop()));
    console.log('ASSETS', a.assets.join(' '));
    a.raised = await page.evaluate(`${raiseMany(a.stmts)}()`);
    await page.waitForTimeout(4000);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.raised === 'raised', `the dialog could not be raised: ${a.raised}`);
    const dlg = page.locator('[data-permission-dialog]');
    await c.visible(dlg.first(), 'the Permission Required dialog did not open');
    const adv = dlg.locator('[data-permission-advanced]').first();
    if (!(await adv.evaluate((e) => e.open))) await adv.locator('summary').first().click();
    await page.waitForTimeout(800);
    const box = dlg.locator('[data-permission-box]').first();
    const style = await box.evaluate((e) => { const s = getComputedStyle(e); return { overflowY: s.overflowY, maxHeight: s.maxHeight, scrollH: e.scrollHeight, clientH: e.clientHeight }; });
    console.log('BOX', JSON.stringify(style));
    c.ok(/auto|scroll/.test(style.overflowY), `statement box overflow-y is ${style.overflowY}, not scrollable`);
    c.ok(style.scrollH > style.clientH, `box does not overflow with ${N} statements (scrollH ${style.scrollH}, clientH ${style.clientH})`);
    const top = await box.evaluate((e) => { e.scrollTop = e.scrollHeight; return e.scrollTop; });
    c.ok(top > 0, 'scrolling the statement box moved nothing (scrollTop stayed 0)');
    const lastVisible = await dlg.locator('[data-permission-statements]').last().evaluate((e) => { const b = e.closest('[data-permission-box]').getBoundingClientRect(); const r = e.getBoundingClientRect(); return r.bottom <= b.bottom + 2; });
    c.ok(lastVisible, 'after scrolling to the end the last statement is not inside the box');
    await dlg.getByRole('button', { name: 'Copy', exact: true }).click();
    await page.waitForTimeout(800);
    c.ok(await dlg.getByRole('button', { name: 'Copied' }).count() === 1, 'the button did not change to Copied');
    const clip = await page.evaluate(() => navigator.clipboard.readText().catch((e) => 'ERR ' + e.message));
    const want = a.stmts.map((s) => `${s};`).join('\n');
    console.log('CLIP lines', clip.split('\n').length, 'first', clip.split('\n')[0].slice(0, 120));
    c.ok(clip === want, `clipboard text differs from the ${N} statements (got ${clip.length} chars, want ${want.length}; head ${JSON.stringify(clip.slice(0, 80))})`);
    const shown = await dlg.locator('[data-permission-statements]').evaluateAll((els) => els.map((e) => e.textContent).join('\n'));
    c.ok(clip === shown, 'clipboard text is not the text shown in the box');
    await page.screenshot({ path: `${a.out}/shots/REQ-348_dialog_${page.viewportSize().width}.png` }).catch(() => {});
    return c.failures;
  },
};
main(spec, import.meta.url);
