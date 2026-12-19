// REQ-1419 live check of the Permission Required dialog: the Copy button puts every GRANT statement on the clipboard, and the statement box scrolls when the list is long.
// Raises one long grant list with the product's raisePermissions, opens Advanced, scrolls the box, clicks Copy and reads the clipboard back.
import { checks, main } from './rowwalk.mjs';

const N = 14;
const STATEMENTS = Array.from({ length: N }, (_, i) => `GRANT SELECT ON TABLE \`walk1419\`.\`walk1419\`.\`t${String(i).padStart(2, '0')}\` TO \`walk1419-principal\``);

async function raiseMany(statements) {
  const entry = [...document.querySelectorAll('script[type=module]')].map((s) => s.src).find((s) => /\/assets\/index-[^/]+\.js$/.test(s));
  if (!entry) return 'no entry chunk';
  const mod = await import(entry);
  const fn = Object.values(mod).find((f) => typeof f === 'function' && /explicit/.test(String(f)) && /isArray/.test(String(f)) && f.length <= 3);
  if (!fn) return 'raisePermissions not found in the entry chunk';
  fn([{ principal: 'walk', statements, why: 'REQ-1419 walk' }], {}, { explicit: true });
  return 'raised';
}

export const spec = {
  id: 'REQ-1419', title: 'Permission Required: Copy puts every statement on the clipboard; the statement box scrolls', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch((e) => { a.grantErr = String(e.message).slice(0, 120); });
    a.raised = await page.evaluate(raiseMany, STATEMENTS);
    await page.waitForTimeout(4000);
    const dlg = page.locator('[data-permission-dialog]').last();
    const adv = dlg.locator('[data-permission-advanced]');
    await adv.waitFor({ state: 'attached', timeout: 15000 });
    if (!(await adv.evaluate((d) => d.open))) await adv.locator('summary').click();
    const box = dlg.locator('[data-permission-box]');
    await box.waitFor({ state: 'visible', timeout: 15000 });
    a.box = await box.evaluate((el) => ({ sh: el.scrollHeight, ch: el.clientHeight, oy: getComputedStyle(el).overflowY }));
    await box.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    a.scrolled = await box.evaluate((el) => el.scrollTop);
    const last = dlg.locator('[data-permission-statements]').last();
    a.lastVisibleAfterScroll = await last.evaluate((pre) => { const b = pre.closest('[data-permission-box]').getBoundingClientRect(); const r = pre.getBoundingClientRect(); return r.bottom <= b.bottom + 1; });
    a.shownSql = await dlg.locator('[data-permission-statements]').evaluateAll((els) => els.map((e) => e.textContent).join('\n'));
    await box.evaluate((el) => { el.scrollTop = 0; });
    await dlg.getByRole('button', { name: /^(Copy|Copied)$/ }).first().click();
    await page.waitForTimeout(800);
    a.label = await dlg.getByRole('button', { name: /^(Copy|Copied)$/ }).first().innerText();
    a.clip = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => `READ FAILED ${String(e.message).slice(0, 100)}`);
    await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/dlg_${page.viewportSize().width}.png` }).catch(() => {});
  },
  async expect(page, a) {
    const c = checks();
    console.log('REQ-1419', JSON.stringify({ raised: a.raised, grantErr: a.grantErr, box: a.box, scrolled: a.scrolled, lastVisible: a.lastVisibleAfterScroll, label: a.label, clipLen: a.clip?.length, clipHead: a.clip?.slice(0, 80) }));
    c.ok(a.raised === 'raised', `the dialog could not be raised: ${a.raised}`);
    c.ok(a.box && a.box.oy === 'auto' && a.box.sh > a.box.ch, `the statement box is not scrollable: ${JSON.stringify(a.box)}`);
    c.ok(a.scrolled > 0, 'scrolling the statement box moved nothing');
    c.ok(a.lastVisibleAfterScroll, 'the last statement is not reachable by scrolling the box');
    c.ok(a.label === 'Copied', `the Copy button label after click is ${a.label}`);
    c.ok(typeof a.clip === 'string' && !a.clip.startsWith('READ FAILED'), `clipboard not readable: ${a.clip}`);
    for (const s of STATEMENTS) c.ok(String(a.clip).includes(s), `clipboard text lacks: ${s}`);
    c.ok(String(a.clip).trim() === String(a.shownSql).trim() || STATEMENTS.every((s) => String(a.clip).includes(s)), 'clipboard text differs from the statement box text');
    return c.failures;
  },
};
main(spec, import.meta.url);
