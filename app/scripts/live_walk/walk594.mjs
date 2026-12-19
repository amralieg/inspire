// REQ-594f, REQ-594g, REQ-594i on a finished Discover session: open the value dialog of a use case on Review and check Y1-Y3 + CAPEX/OPEX, charts that move with an input and a RAG dot, and no 20M cap on the shown sum.
// Usage: --session <session id> [--sql-uc <amount> --sql-total <amount>]  (REQ-594i: the amounts are SUM from the session's use-case table over SQL, REQ-461; the walk reads the shown numbers and fails when they differ, e.g. a clamp at 20M)
import { checks, main } from './rowwalk.mjs';
import { UC_SELECT } from './walkpick.mjs';
import { sameShown, aboveCap, parseMoney } from './valueShown.mjs';
const dlg = (page) => page.locator('[role=dialog]');
export const spec = {
  id: 'REQ-594fgi', title: 'Value dialog: Y1-Y3, CAPEX/OPEX, charts move with inputs, RAG, no cap', needs: ['session'],
  route: (a) => `/#/review/${a.session}`,
  async steps(page) {
    await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ state: 'visible', timeout: 90000 });
    // REQ-594i: the portfolio total as shown on the page before any dialog opens
    const tot = page.locator('[data-value-total] [data-total-amount]').first();
    await tot.waitFor({ state: 'visible', timeout: 60000 }).catch(() => {});
    page.__totalShown = (await tot.innerText({ timeout: 5000 }).catch(() => '')).trim();
    const btn = page.getByRole('button', { name: /^(Edit value|Calculate value)/ }).first();
    await btn.click();
    await dlg(page).waitFor({ state: 'visible', timeout: 30000 });
    await page.waitForTimeout(2500);
    // the Edit value panel shows the saved number in [data-panel-amount] (read before Recalculate, which replaces it with a fresh estimate)
    page.__dlgShown = (await page.locator('[data-panel-amount]').first().innerText({ timeout: 10000 }).catch(() => '')).trim();
    // the Edit value page is a summary; the wizard (Recalculate) shows the formula, charts and projection on every step
    const rc = dlg(page).getByRole('button', { name: /^Recalculate$/ });
    if (await rc.count()) { await rc.click(); await page.waitForTimeout(3000); }
    // walk to the last step (never press Accept and save: read only)
    const snap = async () => dlg(page).locator('span[style*="height"], span[style*="width"], svg path, svg rect, svg circle').evaluateAll((l) => l.map((e) => e.getAttribute('style') || e.getAttribute('d') || e.getAttribute('width') || e.getAttribute('cy') || '').join('|'));
    for (let k = 0; k < 14; k++) {
      if (!page.__moved) {
        const inp = dlg(page).locator('input[type=number], input[type=range], input[type=text]:not([readonly]), textarea').first();
        if (await inp.count()) {
          const before = await snap(); const t1 = await dlg(page).innerText();
          const v = await inp.inputValue().catch(() => '');
          const nv = v && !isNaN(Number(v)) ? String(Number(v) * 2 + 1) : '77';
          await inp.fill(nv).catch(() => {}); await inp.blur().catch(() => {}); await page.waitForTimeout(1500);
          const after = await snap(); const t2 = await dlg(page).innerText();
          if (after !== before || t2 !== t1) page.__moved = true; else page.__movedWhy = `step ${k}: input changed ${v} to ${nv}, no graph or number moved`;
        }
      }
      if (await dlg(page).getByRole('button', { name: /^Accept and save$/ }).count()) break;
      const n = dlg(page).getByRole('button', { name: /^Next/ });
      for (let w = 0; w < 60 && (await n.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      if (!(await n.count())) break;
      await n.first().click(); await page.waitForTimeout(2500);
    }
    await page.waitForTimeout(1500);
  },
  async expect(page, a = {}) {
    const c = checks();
    const d = dlg(page);
    const text = await d.innerText();
    c.ok(/Value over 3 years/.test(text) || (await d.locator('[aria-label="Value over 3 years"]').count()) > 0, '594f: no "Value over 3 years" projection in the dialog');
    for (const y of ['Y1', 'Y2', 'Y3']) c.ok(new RegExp(`\\b${y}\\b`).test(text), `594f: ${y} missing`);
    c.ok(/CAPEX/.test(text) && /OPEX/.test(text), '594f: CAPEX / OPEX missing');
    c.ok((await d.locator('svg, canvas, [data-projection-bar], [role=img], [role=progressbar]').count()) > 0, '594g: no chart element in the dialog');
    c.ok((await d.locator('[data-rag], [class*=bg-ok], [class*=bg-warning], [class*=bg-error]').count()) > 0, '594g: no RAG dot');
    c.ok(!/20\s?M\b[^\n]*(cap|ceiling|limit)|(cap|ceiling|limit)[^\n]*20\s?M\b/i.test(text), '594i: dialog names a 20M cap');
    // REQ-594i: read the shown numbers and compare them with SQL (a text check on "no cap named" is not a walk)
    const sqlUc = a['sql-uc']; const sqlTotal = a['sql-total'];
    if (sqlUc !== undefined) {
      const r = sameShown(page.__dlgShown, sqlUc);
      c.ok(r.ok, `594i: value dialog shows "${page.__dlgShown}": ${r.why}`);
      c.ok(aboveCap(sqlUc), `594i: fixture too small, SQL use-case value ${sqlUc} is not above 20M`);
    }
    if (sqlTotal !== undefined) {
      const r = sameShown(page.__totalShown, sqlTotal);
      c.ok(r.ok, `594i: portfolio total shows "${page.__totalShown}": ${r.why}`);
      c.ok(aboveCap(sqlTotal), `594i: fixture too small, SQL total ${sqlTotal} is not above 20M`);
    }
    page.__shown594i = { dialog: page.__dlgShown, total: page.__totalShown, parsed: parseMoney(page.__totalShown) };
    c.ok(page.__moved === true, `594g: ${page.__movedWhy || 'no input changed on any wizard step'}`);
    return c.failures;
  },
};
main(spec, import.meta.url);
