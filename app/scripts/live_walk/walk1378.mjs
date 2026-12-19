// REQ-1378: the Permission Required dialog's Copy button puts exactly the shown GRANT statements on the clipboard, and the statement box scrolls (max-h-56, overflow-y auto) when the list is long.
// Raises 30 statements with the product's raisePermissions, opens Advanced, scrolls the box to its end, presses Copy and reads the clipboard back.
import { checks, main } from './rowwalk.mjs';

export async function raiseMany(statements) {
  const entry = [...document.querySelectorAll('script[type=module]')].map((s) => s.src).find((s) => /\/assets\/index-[^/]+\.js$/.test(s));
  if (!entry) return 'no entry chunk';
  const mod = await import(entry);
  const fn = Object.values(mod).find((f) => typeof f === 'function' && /explicit/.test(String(f)) && /isArray/.test(String(f)) && f.length <= 3);
  if (!fn) return 'raisePermissions not found in the entry chunk';
  fn([{ principal: 'walk', statements, why: 'REQ-1378 walk' }], {}, { explicit: true });
  return 'raised';
}

const STATEMENTS = Array.from({ length: 30 }, (_, i) => `GRANT SELECT ON TABLE \`walk1378\`.\`s${i % 3}\`.\`t${String(i).padStart(2, '0')}\` TO \`walk1378-principal\``);
const WANT = STATEMENTS.map((s) => `${s};`).join('\n');
let got = {};

export const spec = {
  id: 'REQ-1378', title: 'Permission Required: Copy puts the shown GRANT SQL on the clipboard; the statement box scrolls', needs: [],
  route: () => '/#/home',
  async steps(page) {
    got = {};
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(page.url()).origin }).catch((e) => { got.grantErr = e.message.slice(0, 120); });
    got.raised = await page.evaluate(raiseMany, STATEMENTS);
    const dlg = page.locator('[data-permission-dialog]');
    await dlg.first().waitFor({ state: 'visible', timeout: 20000 });
    const adv = page.locator('[data-permission-advanced]');
    if (!(await adv.evaluate((d) => d.open))) await adv.locator('summary').click();
    const box = page.locator('[data-permission-box]');
    await box.waitFor({ state: 'visible', timeout: 10000 });
    got.box = await box.evaluate((el) => ({ overflowY: getComputedStyle(el).overflowY, client: el.clientHeight, scroll: el.scrollHeight, max: getComputedStyle(el).maxHeight }));
    await box.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    got.scrolled = await box.evaluate((el) => ({ top: el.scrollTop, atEnd: Math.abs(el.scrollHeight - el.clientHeight - el.scrollTop) < 2 }));
    got.lastVisible = await page.locator('[data-permission-statements]', { hasText: 't29' }).first().isVisible().catch(() => false);
    got.dialogInViewport = await dlg.first().evaluate((el) => { const r = el.querySelector('[role=dialog],div')?.getBoundingClientRect(); return !!r && r.bottom <= innerHeight + 1; }).catch(() => null);
    const copy = dlg.getByRole('button', { name: /^copy$/i });
    await copy.first().click({ timeout: 10000 });
    await page.waitForTimeout(800);
    got.label = (await dlg.getByRole('button', { name: /^copied$/i }).count()) ? 'Copied' : 'not Copied';
    got.clip = await page.evaluate(() => navigator.clipboard.readText().catch((e) => `ERR ${e.message}`));
    got.shown = await page.locator('[data-permission-statements]').allInnerTexts();
  },
  async expect() {
    const c = checks();
    console.log('REQ-1378', JSON.stringify({ ...got, clip: String(got.clip).length, shown: got.shown?.length }));
    c.ok(got.raised === 'raised', `the dialog could not be raised: ${got.raised}`);
    c.ok(got.box?.overflowY === 'auto', `the statement box overflow-y is ${got.box?.overflowY}, expected auto`);
    c.ok(got.box && got.box.scroll > got.box.client && got.box.client <= 224, `the box is not a bounded scroller: client ${got.box?.client}, scroll ${got.box?.scroll}`);
    c.ok(got.scrolled?.top > 0 && got.scrolled?.atEnd, `the box did not scroll to its end: ${JSON.stringify(got.scrolled)}`);
    c.ok(got.lastVisible, 'the last statement (t29) is not visible after scrolling the box');
    c.ok(got.label === 'Copied', `the Copy button did not say Copied (${got.label})`);
    c.ok(got.clip === WANT, `clipboard text differs from the shown statements: got ${String(got.clip).slice(0, 160)}`);
    c.ok((got.shown || []).join('\n') === WANT, 'the shown SQL differs from the expected statements');
    return c.failures;
  },
};
main(spec, import.meta.url);
