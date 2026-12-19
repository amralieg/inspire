// REQ-230 gap: Permission Required dialog, the Copy button's clipboard text and the scrollable statement box.
// Raises one grant list of 14 statements with the product's raisePermissions, then checks (1) [data-permission-box] is a bounded, scrollable
// box (overflow-y auto, scrollHeight > clientHeight, scrolls to its end) and (2) Copy puts every statement on the clipboard, unchanged and in order.
// The text is read from the page's own navigator.clipboard.writeText call (a headless context may refuse the real clipboard).
import { checks, main } from './rowwalk.mjs';
import { raiseInPage } from './walk311.mjs';

const STATEMENTS = Array.from({ length: 14 }, (_, i) => `GRANT SELECT ON TABLE \`walk230\`.\`walk230\`.\`table_${String(i + 1).padStart(2, '0')}\` TO \`walk230-principal\``);

export const spec = {
  id: 'REQ-230', title: 'Permission Required: Copy puts every statement on the clipboard; the statement box scrolls', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    await page.evaluate(() => {
      window.__copied = [];
      const real = navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText.bind(navigator.clipboard) : null;
      if (navigator.clipboard) navigator.clipboard.writeText = (t) => { window.__copied.push(String(t)); return real ? real(t).catch(() => undefined) : Promise.resolve(); };
    });
    a.raised = await page.evaluate(async (sqls) => {
      const entry = [...document.querySelectorAll('script[type=module]')].map((s) => s.src).find((s) => /\/assets\/index-[^/]+\.js$/.test(s));
      if (!entry) return 'no entry chunk';
      const mod = await import(entry);
      const fn = Object.values(mod).find((f) => typeof f === 'function' && /explicit/.test(String(f)) && /isArray/.test(String(f)) && f.length <= 3);
      if (!fn) return 'raisePermissions not found in the entry chunk';
      fn([{ principal: 'walk', statements: sqls, why: 'REQ-230 walk' }], {}, { explicit: true });
      return 'raised';
    }, STATEMENTS);
    void raiseInPage;
    await page.waitForTimeout(4000);
    const box = page.locator('[data-permission-box]').first();
    a.box = await box.evaluate((el) => {
      const cs = getComputedStyle(el);
      const before = el.scrollTop;
      el.scrollTop = el.scrollHeight;
      return { overflowY: cs.overflowY, clientHeight: el.clientHeight, scrollHeight: el.scrollHeight, scrolledTo: el.scrollTop, before, maxHeight: cs.maxHeight };
    }).catch(() => null);
    const dlg = page.getByRole('dialog').first();
    await dlg.getByRole('button', { name: /^copy$/i }).first().click({ timeout: 10000 });
    await page.waitForTimeout(1200);
    a.copied = await page.evaluate(() => window.__copied);
    a.label = await dlg.getByRole('button', { name: /^(copied|copy)$/i }).first().innerText().catch(() => '');
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.raised === 'raised', `could not raise: ${a.raised}`);
    c.ok(!!a.box, '[data-permission-box] not found in the dialog');
    if (a.box) {
      console.log(`REQ-230 box ${JSON.stringify(a.box)} copiedCalls=${(a.copied || []).length} label=${a.label}`);
      c.ok(a.box.overflowY === 'auto' || a.box.overflowY === 'scroll', `statement box overflow-y is ${a.box.overflowY}`);
      c.ok(a.box.scrollHeight > a.box.clientHeight, `statement box does not overflow (scrollHeight ${a.box.scrollHeight} <= clientHeight ${a.box.clientHeight}): it is not bounded`);
      c.ok(a.box.scrolledTo > a.box.before, 'statement box did not scroll');
    }
    const text = (a.copied || []).join('\n');
    c.ok((a.copied || []).length >= 1, 'Copy did not hand any text to the clipboard');
    let at = -1;
    STATEMENTS.forEach((s) => { const i = text.indexOf(s, at + 1); c.ok(i > at, `clipboard text misses or reorders: ${s}`); if (i > at) at = i; });
    c.ok(a.label === 'Copied', `Copy button label is "${a.label}", expected Copied`);
    return c.failures;
  },
};
main(spec, import.meta.url);
