// REQ-770: the value box Edit looks like the use case name Edit (same size and style); Edit opens the current number, "How did I calculate it" and Keep / Let me add manually / Recalculate.
// Usage: --session <run id> (a finished run with a valued use case) or default route /#/demo/kinds-retail/review. One screenshot per viewport: shots/REQ-770_<viewport>.png.
import { checks, main } from './rowwalk.mjs';
const faceOf = (loc) => loc.first().evaluate((el) => { const c = getComputedStyle(el); const r = el.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), fs: c.fontSize, fw: c.fontWeight, br: c.borderRadius, bg: c.backgroundColor, color: c.color, text: el.innerText.trim() }; });
export const spec = {
  id: 'REQ-770', title: 'Value Edit matches name Edit; Edit panel offers Keep / Let me add manually / Recalculate', needs: [],
  route: (a) => (a.session ? `/#/review/${a.session}` : '/#/demo/kinds-retail/review'),
  async steps(page, a) {
    await page.waitForTimeout(6000);
    const s = (a.state = {});
    const nameEdit = page.locator('button[aria-label^="Rename "]');
    const valEdit = page.locator('[data-value-edit]');
    if (!(await valEdit.count()) && !(await nameEdit.count())) { const row = page.getByRole('checkbox', { name: /^Select (?!all$)/ }).first(); if (await row.count()) await row.locator('xpath=ancestor::*[self::li or self::div][1]').click().catch(() => {}); }
    await nameEdit.first().waitFor({ timeout: 30000 }).catch(() => {});
    if (!(await valEdit.count())) { const t = page.locator('[data-uc-row], [data-use-case], article, li').first(); await t.click().catch(() => {}); await page.waitForTimeout(3000); }
    s.nameEditCount = await nameEdit.count(); s.valueEditCount = await valEdit.count();
    if (s.nameEditCount) s.nameFace = await faceOf(nameEdit);
    if (s.valueEditCount) s.valueFace = await faceOf(valEdit);
    if (s.valueEditCount) {
      await valEdit.first().click();
      const P = page.locator('[data-value-edit-panel]');
      await P.first().waitFor({ timeout: 20000 }).catch(() => {});
      s.panelText = (await P.first().innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 700);
      s.panelButtons = await P.getByRole('button').allInnerTexts().catch(() => []);
      await page.screenshot({ path: `${a.out}/shots/REQ-770_panel_${a.viewport || 'vp'}.png` }).catch(() => {});
    }
  },
  async expect(page, a) {
    const c = checks(); const s = a.state || {};
    console.log('REQ770 state', JSON.stringify(s));
    c.ok(s.nameEditCount > 0, 'no name Edit (Rename) button on the page');
    c.ok(s.valueEditCount > 0, 'no value Edit button on the page');
    if (s.nameFace && s.valueFace) for (const k of ['h', 'fs', 'fw', 'br', 'bg', 'color', 'text']) c.ok(s.nameFace[k] === s.valueFace[k], `Edit faces differ on ${k}: name=${s.nameFace[k]} value=${s.valueFace[k]}`);
    const t = s.panelText || '';
    c.ok(/How did I calculate it/i.test(t), `panel lacks "How did I calculate it": ${t.slice(0, 200)}`);
    for (const b of [/^Keep this number/, /^Let me add manually/, /^Recalculate/]) c.ok((s.panelButtons || []).some((x) => b.test(x.trim())), `panel lacks button ${b}: ${JSON.stringify(s.panelButtons)}`);
    c.ok(/[$€£]\s?[\d.,]+|\d/.test(t), 'panel shows no current number');
    return c.failures;
  },
};
main(spec, import.meta.url);
