// REQ-645: the Permission Required dialog's Copy button puts every GRANT statement on the clipboard, and the statement box scrolls when the list is long.
// Usage: --app-sp <App service principal client id> --schema <catalog.schema>. The dialog is raised with the product's own raisePermissions (found in the served entry chunk) for several GRANTs on invented schemas,
// so nothing is granted and nothing is sent: the walk never presses Request access (it files a request to a data owner, a message to another person).
import { checks, main } from './rowwalk.mjs';

export const COUNT = 12;
// Only the Advanced section's own summary: its SQL block holds a nested <details><summary>, so a bare 'summary' matches two elements (strict-mode violation).
export const ADVANCED_SUMMARY = '[data-permission-advanced] > summary';
export const statementsFor = (cat, sp) => Array.from({ length: COUNT }, (_, i) => `GRANT USE SCHEMA ON SCHEMA \`${cat}\`.\`walk645_s${i + 1}\` TO \`${sp}\``);
export const expectedCopy = (statements) => statements.map((s) => (s.endsWith(';') ? s : `${s};`)).join('\n');

// Runs in the page: the same module instance the App uses, one permission entry holding every statement.
export async function raiseMany(statements) {
  const entry = [...document.querySelectorAll('script[type=module]')].map((s) => s.src).find((s) => /\/assets\/index-[^/]+\.js$/.test(s));
  if (!entry) return 'no entry chunk';
  const mod = await import(entry);
  const fn = Object.values(mod).find((f) => typeof f === 'function' && /explicit/.test(String(f)) && /isArray/.test(String(f)) && f.length <= 3);
  if (!fn) return 'raisePermissions not found in the entry chunk';
  fn([{ principal: 'walk', statements, why: 'REQ-645 walk' }], {}, { explicit: true });
  return 'raised';
}

// Runs in the page: records what the Copy button writes, then lets the real call through (a refusal still reaches the product).
export function recordClipboard() {
  window.__copied = null;
  const orig = navigator.clipboard.writeText.bind(navigator.clipboard);
  navigator.clipboard.writeText = (t) => { window.__copied = String(t); return orig(t); };
  return true;
}

// Runs in the page: how the statement box scrolls.
export function boxMetrics() {
  const box = document.querySelector('[data-permission-box]');
  if (!box) return null;
  const overflowY = getComputedStyle(box).overflowY;
  const before = box.scrollTop;
  box.scrollTop = 60;
  const after = box.scrollTop;
  box.scrollTop = before;
  return { overflowY, clientHeight: box.clientHeight, scrollHeight: box.scrollHeight, scrolled: after > before };
}

export const spec = {
  id: 'REQ-645', title: 'Permission Required: Copy puts every statement on the clipboard, the statement box scrolls', needs: ['app-sp', 'schema'],
  route: () => '/#/home',
  async steps(page, a) {
    const cat = String(a.schema).split('.')[0];
    a.statements = statementsFor(cat, a['app-sp']);
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    a.raised = await page.evaluate(raiseMany, a.statements);
    await page.waitForTimeout(6000);
    const dlg = page.getByRole('dialog');
    const adv = page.locator('[data-permission-advanced]');
    if (await adv.count() && !(await adv.first().evaluate((e) => e.open))) await page.locator(ADVANCED_SUMMARY).first().click();
    await page.waitForTimeout(500);
    a.metrics = await page.evaluate(boxMetrics);
    await page.evaluate(recordClipboard);
    await dlg.getByRole('button', { name: /^copy$/i }).first().click();
    await page.waitForTimeout(1000);
    a.copied = await page.evaluate(() => window.__copied);
    a.copyLabel = await dlg.getByRole('button', { name: /^(copy|copied)$/i }).first().innerText().catch(() => '');
    a.realClipboard = await page.evaluate(() => navigator.clipboard.readText().catch(() => null));
    await page.locator('[data-permission-box]').first().evaluate((e) => { e.scrollTop = e.scrollHeight; });
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.raised === 'raised', `the dialog could not be raised: ${a.raised}`);
    await c.visible(page.getByRole('dialog'), 'the Permission Required dialog did not open');
    const m = a.metrics;
    c.ok(!!m, 'the statement box ([data-permission-box]) is not on the page');
    if (m) {
      c.ok(/auto|scroll/.test(m.overflowY), `the statement box does not scroll (overflow-y ${m.overflowY})`);
      c.ok(m.scrollHeight > m.clientHeight, `the ${COUNT} statements do not overflow the box (${m.scrollHeight} <= ${m.clientHeight})`);
      c.ok(m.scrolled, 'setting scrollTop did not move the statement box');
    }
    c.ok(a.copied === expectedCopy(a.statements || []), `the Copy button wrote the wrong text: ${JSON.stringify(String(a.copied).slice(0, 200))}`);
    c.ok(a.copyLabel === 'Copied', `the Copy button label is ${JSON.stringify(a.copyLabel)}, not Copied`);
    a.clip = a.realClipboard === null ? 'real-clipboard-read-refused(recorded-writeText-text-used)' : (a.realClipboard === a.copied ? 'real-clipboard-matches' : 'real-clipboard-DIFFERS');
    c.ok(a.realClipboard === null || a.realClipboard === a.copied, 'the real clipboard text differs from what Copy wrote');
    console.log(`REQ-645 overflowY=${m && m.overflowY} box=${m && m.clientHeight}/${m && m.scrollHeight} copiedLines=${String(a.copied || '').split('\n').length} label=${a.copyLabel} ${a.clip}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
