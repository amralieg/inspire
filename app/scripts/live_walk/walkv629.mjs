// REQ-629 gap (v629): the Permission Required dialog's Copy button puts the GRANT statements on the clipboard, and the statement box scrolls.
// Path: Home, raise the dialog with the product's own raisePermissions (as walk311) for 12 GRANTs, open Advanced, read the box style, press Copy, read the clipboard back.
// Usage: no arguments. One screenshot per viewport: shots/REQ-629_<viewport>.png. The walk sends nothing (no Request access click).
import { checks, main } from './rowwalk.mjs';
import { permissionStatement } from './permissionStatements.mjs';

// Same lookup as walk311's raiseInPage (the served entry chunk's raisePermissions), but one permission carrying every statement.
async function raiseMany(statements) {
  const entry = [...document.querySelectorAll('script[type=module]')].map((s) => s.src).find((s) => /\/assets\/index-[^/]+\.js$/.test(s));
  if (!entry) return 'no entry chunk';
  const mod = await import(entry);
  const fn = Object.values(mod).find((f) => typeof f === 'function' && /explicit/.test(String(f)) && /isArray/.test(String(f)) && f.length <= 3);
  if (!fn) return 'raisePermissions not found in the entry chunk';
  fn([{ principal: 'walk', statements, why: 'REQ-629 walk' }], {}, { explicit: true });
  return 'raised';
}
const notes = () => (globalThis.__v629 ||= {});
const STATEMENTS = Array.from({ length: 12 }, (_, i) => permissionStatement('selectTableQuoted', { cat: 'walk_cat', sch: 'walk_schema', table: `t${i + 1}`, sp: 'walk-principal' }));
export const spec = {
  id: 'REQ-629', title: 'Permission dialog: Copy puts the statements on the clipboard; the statement box scrolls', needs: [],
  expectedBad: [],
  route: () => '/#/home',
  async steps(page) {
    const n = notes();
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(page.url()).origin }).catch((e) => { n.grantErr = String(e.message).slice(0, 120); });
    n.raised = await page.evaluate(raiseMany, STATEMENTS).catch((e) => `raise failed: ${String(e.message).slice(0, 120)}`);
    await page.locator('[data-permission-dialog]').first().waitFor({ timeout: 30000 }).catch(() => {});
    await page.waitForTimeout(3000);
    const adv = page.locator('[data-permission-advanced]').first();
    if (await adv.count() && !(await adv.evaluate((el) => el.open))) await adv.locator('summary').click();
    await page.locator('[data-permission-box]').first().waitFor({ timeout: 10000 }).catch(() => {});
    n.box = await page.locator('[data-permission-box]').first().evaluate((el) => { const c = getComputedStyle(el); return { y: c.overflowY, max: c.maxHeight, scroll: el.scrollHeight, client: el.clientHeight }; }).catch(() => null);
    if (n.box) { // scroll to the end: the last statement must be reachable
      n.scrolled = await page.locator('[data-permission-box]').first().evaluate((el) => { el.scrollTop = el.scrollHeight; return el.scrollTop; });
    }
    n.shown = await page.locator('[data-permission-statements]').first().innerText().catch(() => '');
    await page.evaluate(() => navigator.clipboard.writeText('v629-sentinel')).catch(() => {});
    await page.locator('[data-permission-advanced]').first().getByRole('button', { name: /^Copy$|^Copied$/ }).first().click().catch((e) => { n.clickErr = String(e.message).slice(0, 120); });
    await page.waitForTimeout(800);
    n.clip = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => `read failed: ${String(e.message).slice(0, 120)}`);
    n.label = await page.locator('[data-permission-advanced]').first().getByRole('button', { name: /^Copy$|^Copied$/ }).first().innerText().catch(() => '');
    await page.locator('[data-permission-box]').first().evaluate((el) => { el.scrollTop = 0; }).catch(() => {});
  },
  async expect() {
    const c = checks(); const n = notes();
    c.ok(n.raised === 'raised', `the dialog could not be raised: ${n.raised}`);
    c.ok(n.box, 'no [data-permission-box] statement box under Advanced');
    if (n.box) {
      c.ok(n.box.y === 'auto', `statement box overflow-y is ${n.box.y}, not auto`);
      c.ok(n.box.max !== 'none', 'statement box has no max-height');
      c.ok(n.box.scroll > n.box.client, `statement box does not overflow (scrollHeight ${n.box.scroll} <= clientHeight ${n.box.client}): nothing to scroll`);
      c.ok(n.scrolled > 0, 'statement box did not scroll (scrollTop stayed 0)');
    }
    c.ok(n.label === 'Copied', `Copy button label after click is "${n.label}" (${n.clickErr || ''})`);
    c.ok(typeof n.clip === 'string' && STATEMENTS.every((s) => n.clip.includes(s)), `clipboard lacks the GRANT statements: ${String(n.clip).slice(0, 200)}`);
    c.ok(n.clip !== 'v629-sentinel', 'clipboard still holds the sentinel: Copy wrote nothing');
    c.ok(n.shown.trim() === String(n.clip).trim(), 'clipboard text differs from the statements shown in the box');
    console.log('V629 ' + JSON.stringify({ box: n.box, scrolled: n.scrolled, label: n.label, clipLen: String(n.clip).length, grantErr: n.grantErr }));
    return c.failures;
  },
};
main(spec, import.meta.url);
