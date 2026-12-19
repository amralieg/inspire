// REQ-572 gap (REQ-220 dialog): the Permission Required dialog's Copy button puts every GRANT statement on the clipboard, one per line,
// and the statement box scrolls when the list is long. Raises 14 statements with the product's raisePermissions, opens Advanced, scrolls the box, clicks Copy.
import { checks, main } from './rowwalk.mjs';

const STATEMENTS = Array.from({ length: 14 }, (_, i) => `GRANT USE SCHEMA ON SCHEMA \`walk572\`.\`s${i}\` TO \`walk572-principal\``);

export const spec = {
  id: 'REQ-572-gap', title: 'Permission Required: Copy puts every statement on the clipboard, the statement box scrolls', needs: [],
  route: () => '/#/build',
  async steps(page, a) {
    a.clicks = [];
    await page.waitForTimeout(6000);
    await page.evaluate(() => { window.__copied = null; const c = navigator.clipboard; if (c) { const w = c.writeText.bind(c); c.writeText = async (t) => { window.__copied = t; return w(t).catch(() => {}); }; } });
    a.raised = await page.evaluate(async (sts) => {
      const entry = [...document.querySelectorAll('script[type=module]')].map((s) => s.src).find((s) => /\/assets\/index-[^/]+\.js$/.test(s));
      if (!entry) return 'no entry chunk';
      const mod = await import(entry);
      const fn = Object.values(mod).find((f) => typeof f === 'function' && /explicit/.test(String(f)) && /isArray/.test(String(f)) && f.length <= 3);
      if (!fn) return 'raisePermissions not found';
      fn([{ principal: 'walk', statements: sts, why: 'REQ-572 gap walk' }], {}, { explicit: true });
      return 'raised';
    }, STATEMENTS);
    a.clicks.push('raised 14 GRANT statements');
    const dlg = page.locator('[data-permission-dialog]').last();
    await dlg.waitFor({ timeout: 20000 });
    const adv = dlg.locator('[data-permission-advanced]');
    if (!(await adv.evaluate((d) => d.open))) { await adv.locator('summary').click({ timeout: 10000 }); a.clicks.push('opened Advanced'); }
    const box = dlg.locator('[data-permission-box]');
    await box.waitFor({ timeout: 10000 });
    a.box = await box.evaluate((el) => ({ overflowY: getComputedStyle(el).overflowY, client: el.clientHeight, scroll: el.scrollHeight }));
    a.scrolled = await box.evaluate(async (el) => { el.scrollTop = el.scrollHeight; await new Promise((r) => setTimeout(r, 200)); return el.scrollTop; });
    a.clicks.push('scrolled the statement box to the bottom');
    await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/gap_dialog.png` }).catch(() => {});
    await dlg.getByRole('button', { name: /^Copy$|^Copied$/ }).first().click({ timeout: 10000 }); a.clicks.push('clicked Copy');
    await page.waitForTimeout(800);
    a.copied = await page.evaluate(() => window.__copied);
    a.status = await dlg.getByRole('button', { name: /^Copied$/ }).count();
    a.shownStatements = await dlg.locator('[data-permission-statements]').allInnerTexts();
  },
  async expect(page, a) {
    const c = checks();
    const want = STATEMENTS.map((s) => `${s};`).join('\n');
    console.log(`REQ-572-gap box=${JSON.stringify(a.box)} scrolled=${a.scrolled} copiedLen=${(a.copied || '').length} wantLen=${want.length} status=${a.status}`);
    c.ok(a.raised === 'raised', `could not raise the dialog: ${a.raised}`);
    c.ok(a.box && /auto|scroll/.test(a.box.overflowY), `the statement box does not scroll (overflow-y ${a.box && a.box.overflowY})`);
    c.ok(a.box && a.box.scroll > a.box.client, `14 statements do not overflow the box (client ${a.box && a.box.client}, scroll ${a.box && a.box.scroll})`);
    c.ok(a.scrolled > 0, 'scrolling the statement box did not move it');
    c.ok(a.copied === want, `the clipboard text is not the 14 statements, one per line, each ending with ;: got ${JSON.stringify((a.copied || '').slice(0, 160))}`);
    c.ok(a.status === 1, 'the button did not read Copied after the click');
    return c.failures;
  },
};
main(spec, import.meta.url);
