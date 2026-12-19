// REQ-214 gap (v214): the permission dialog's Copy button puts only the GRANT statements on the clipboard, and the statement box is bounded and scrolls.
// Path: the REQ-546 path (Get Started, Start New Discovery, Data step, Let me choose, tick a partly readable catalog, Next) raises the dialog; open Advanced, read the box, press Copy, read the clipboard.
// Usage: no arguments (optional --catalog NAME). One screenshot per viewport: shots/REQ-214_<viewport>.png. Failure names what was seen; no dialog is BLOCKED (named).
import { spec as wkui } from './walkwkui546.mjs';
import { checks, main } from './rowwalk.mjs';
const notes = () => (globalThis.__walk214 ||= {});
export const spec = {
  id: 'REQ-214', title: 'Permission dialog: Copy puts only the GRANT statements on the clipboard; the statement box scrolls', needs: [],
  expectedBad: wkui.expectedBad, route: wkui.route,
  async steps(page, a) {
    const n = notes();
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    await wkui.steps(page, a);
    const dlg = page.locator('[data-permission-dialog]').first();
    n.dialog = await dlg.count();
    if (!n.dialog) return;
    await dlg.locator('details[data-permission-advanced]').evaluate((el) => { el.open = true; }).catch(() => {});
    n.box = await dlg.locator('[data-permission-box]').first().evaluate((el) => { const c = getComputedStyle(el); return { y: c.overflowY, max: c.maxHeight, scroll: el.scrollHeight, client: el.clientHeight }; }).catch(() => null);
    n.shown = await dlg.locator('[data-permission-statements]').evaluateAll((es) => es.map((e) => e.innerText.trim())).catch(() => []);
    const copy = dlg.getByRole('button', { name: 'Copy', exact: true });
    n.copyButtons = await copy.count();
    if (n.copyButtons) {
      await copy.first().click();
      await page.waitForTimeout(1000);
      n.label = await dlg.getByRole('button', { name: /^(Copied|Select and copy)$/ }).first().innerText().catch(() => '');
      n.clip = await page.evaluate(() => navigator.clipboard.readText()).catch((e) => 'CLIPBOARD-ERROR ' + e.message);
    }
    n.dlgText = (await dlg.innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 600);
  },
  async expect(page, a) {
    const c = checks(); const n = notes();
    c.ok(n.dialog, 'BLOCKED: no permission dialog was raised (' + (n.rowText || 'no row') + ')');
    if (!n.dialog) return c.failures;
    c.ok(n.copyButtons === 1, `expected one Copy button, saw ${n.copyButtons}: ${n.dlgText}`);
    c.ok(n.box && n.box.y === 'auto' && n.box.max !== 'none', 'statement box is not height-bounded and scrolling: ' + JSON.stringify(n.box));
    c.ok(n.label === 'Copied', 'the button did not read Copied after the click: ' + n.label);
    const lines = (n.clip || '').split('\n').filter(Boolean);
    c.ok(lines.length > 0 && lines.every((l) => /^GRANT .+;$/.test(l)), 'clipboard text is not only GRANT statements ending in ;: ' + JSON.stringify((n.clip || '').slice(0, 300)));
    c.ok(!/Rebuild|Try again|Copy the text/.test(n.clip || ''), 'clipboard carries reason or instruction text');
    console.log('REQ214 ' + JSON.stringify({ box: n.box, statementsShown: n.shown.length, clipLines: lines.length, label: n.label }));
    return c.failures;
  },
};
main(spec, import.meta.url);
