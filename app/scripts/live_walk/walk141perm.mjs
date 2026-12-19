// REQ-141 gap: the Permission Required dialog's Copy button puts the statements on the clipboard, and the statement box scrolls when the list is long.
// Usage: (no args). Raises the dialog with the product's own raisePermissions for 40 GRANT statements, opens Advanced, checks the box scrolls, presses Copy and reads the clipboard back.
// The walk never presses Request access: it would message another person.
import { checks, main } from './rowwalk.mjs';

const N = 40;
const stmt = (i) => `GRANT SELECT ON TABLE \`walk141\`.\`s${i}\`.\`t${i}\` TO \`walk141-principal\``;
export const expected = () => Array.from({ length: N }, (_, i) => `${stmt(i)};`).join('\n');

export const spec = {
  id: 'REQ-141', title: 'Permission Required: Copy puts the statements on the clipboard, the statement box scrolls', needs: [],
  route: () => '/#/home',
  async steps(page, a) {
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(page.url()).origin }).catch(() => {});
    a.raised = await page.evaluate(async ([n]) => {
      const entry = [...document.querySelectorAll('script[type=module]')].map((s) => s.src).find((s) => /\/assets\/index-[^/]+\.js$/.test(s));
      if (!entry) return 'no entry chunk';
      const mod = await import(entry);
      const fn = Object.values(mod).find((f) => typeof f === 'function' && /explicit/.test(String(f)) && /isArray/.test(String(f)) && f.length <= 3);
      if (!fn) return 'raisePermissions not found in the entry chunk';
      const s = Array.from({ length: n }, (_, i) => `GRANT SELECT ON TABLE \`walk141\`.\`s${i}\`.\`t${i}\` TO \`walk141-principal\``);
      fn([{ principal: 'walk', statements: s, why: 'REQ-141 walk' }], {}, { explicit: true });
      return 'raised';
    }, [N]);
    await page.waitForTimeout(5000);
    const adv = page.locator('[data-permission-advanced]');
    if (await adv.count()) await adv.evaluate((d) => { d.open = true; });
    await page.waitForTimeout(800);
    a.box = await page.locator('[data-permission-box]').first().evaluate((e) => ({ sh: e.scrollHeight, ch: e.clientHeight, oy: getComputedStyle(e).overflowY })).catch(() => null);
    const before = await page.locator('[data-permission-box]').first().evaluate((e) => { e.scrollTop = 0; return e.scrollTop; }).catch(() => -1);
    a.scrolled = await page.locator('[data-permission-box]').first().evaluate((e) => { e.scrollTop = e.scrollHeight; return e.scrollTop; }).catch(() => -1);
    a.before = before;
    await page.locator('[role=dialog]').getByRole('button', { name: /^Copy$/ }).first().click();
    await page.waitForTimeout(1500);
    a.label = await page.locator('[role=dialog]').getByRole('button', { name: /^(Copied|Copy)$/ }).first().innerText().catch(() => '');
    a.clip = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => `ERR ${e.message}`);
  },
  async expect(page, a) {
    const c = checks();
    c.ok(a.raised === 'raised', `the dialog could not be raised: ${a.raised}`);
    await c.visible(page.getByRole('dialog'), 'the Permission Required dialog did not open');
    c.ok(a.box && a.box.oy === 'auto' && a.box.sh > a.box.ch, `the statement box does not scroll: ${JSON.stringify(a.box)}`);
    c.ok(a.scrolled > a.before, `the statement box did not move when scrolled (${a.before} -> ${a.scrolled})`);
    c.ok(a.label === 'Copied', `the Copy button label after the click is "${a.label}", not Copied`);
    c.ok(a.clip === expected(), `clipboard text differs from the statements: ${String(a.clip).slice(0, 200)}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
