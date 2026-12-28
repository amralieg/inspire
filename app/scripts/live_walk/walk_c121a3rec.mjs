// c121a3 (REQ-400, REQ-397, REQ-398): on a built MVP App open a record from the work list and check the record panel.
// REQ-400 the panel's "Compared to the rest" line gives score vs population average and spread and a rank; REQ-397 one primary action, a short secondary row, one note box;
// REQ-398 Resolve (Mark done) closes the panel, the toast reads on at most two lines with Undo, Undo reopens the panel. Usage: WALK_APP = the built MVP App URL; optional --page PAGE_ID.
// Resolve is undone at the end of the row, so the record ends in the state it started in. A missing control is FAIL.
import { checks, main } from './rowwalk.mjs';
const out = { text: [], acts: [], toast: {}, reopened: false };
export const spec = {
  id: 'REQ-c121a3rec', title: 'Record panel: population line, one primary action, Mark done and Undo', needs: [],
  route: () => '/',
  async steps(page, a) {
    for (const k of Object.keys(out)) out[k] = Array.isArray(out[k]) ? [] : (typeof out[k] === 'object' ? {} : false);
    let pid = a.page;
    if (!pid) { const j = await page.evaluate(async () => (await fetch('/api/app')).json()); pid = j.pages?.find((p) => p.records)?.id || j.pages?.[0]?.id; }
    out.pid = pid;
    await page.goto(page.url().split('#')[0] + `#/${pid}/work`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(5000);
    const all = page.locator('button:text-is("All records")').first();
    if (await all.count()) { await all.click().catch(() => {}); await page.waitForTimeout(3000); }
    const cells = page.locator('.cell-t');
    await cells.first().waitFor({ state: 'visible', timeout: 45000 });
    out.rowCount = await cells.count();
    const drawer = page.locator('dialog.drawer[open]');
    // REQ-400: look through the first rows for the one that carries the population line (an outlier record).
    for (let i = 0; i < Math.min(out.rowCount, 8); i++) {
      await cells.nth(i).click(); await drawer.locator('.dr-act').waitFor({ timeout: 20000 }).catch(() => {});
      await page.waitForTimeout(2500);
      const t = (await drawer.locator('.compared').first().innerText().catch(() => '')).trim();
      out.text.push(t);
      if (t) { out.idx = i; break; }
      await page.keyboard.press('Escape'); await page.waitForTimeout(800);
    }
    if (out.idx === undefined) { await cells.first().click(); await drawer.locator('.dr-act').waitFor({ timeout: 20000 }); out.idx = 0; }
    out.panelText = (await drawer.innerText()).replace(/\s+/g, ' ').slice(0, 1400);
    // REQ-397
    out.primary = await drawer.locator('.dr-act .btn--pri').count();
    out.secondary = (await drawer.locator('.dr-act .dr-acts > *:visible').allInnerTexts()).map((t) => t.trim()).filter(Boolean);
    out.textareas = await drawer.locator('textarea:visible').count();
    out.forms = await drawer.locator('form.act-form').count();
    out.buttons = (await drawer.locator('button:visible').allInnerTexts()).map((t) => t.trim()).filter(Boolean);
    await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/shots/c121a3_panel_${out.idx}.png` }).catch(() => {});
    // REQ-398
    const title = await drawer.locator('.panel-h h2').innerText().catch(() => '');
    await drawer.getByRole('button', { name: /^Resolve/ }).first().click();
    await page.waitForFunction(() => document.querySelector('.toast.is-on .toast-a'), null, { timeout: 20000 });
    out.closedAfterResolve = (await page.locator('dialog.drawer[open]').count()) === 0;
    out.toast = await page.evaluate(() => {
      const t = document.querySelector('.toast.is-on .toast-t');
      return { text: t?.textContent || '', lines: t ? Math.round(t.getBoundingClientRect().height / parseFloat(getComputedStyle(t).lineHeight)) : -1,
        buttons: [...document.querySelectorAll('.toast.is-on .toast-a button')].map((b) => b.textContent.trim()) };
    });
    await page.screenshot({ path: `${process.env.WALK_OUT || '.'}/shots/c121a3_toast.png` }).catch(() => {});
    await page.locator('.toast-a').getByRole('button', { name: 'Undo' }).click();
    await page.waitForFunction((t) => document.querySelector('dialog.drawer[open] .panel-h h2')?.textContent === t, title, { timeout: 20000 })
      .then(() => { out.reopened = true; }).catch(() => {});
    await page.waitForTimeout(1500);
  },
  async expect() {
    const c = checks(); const t = out.text.find(Boolean) || '';
    console.log('c121a3rec', JSON.stringify(out));
    c.ok(!!t, `no "Compared to the rest" line in the first ${out.text.length} records`);
    c.ok(/average|mean/i.test(t), `no average in: ${t}`);
    c.ok(/sigma|z-score|\bsd\b|spread|standard deviation/i.test(t), `no spread or z-score in: ${t}`);
    c.ok(/rank/i.test(t), `no rank in: ${t}`);
    c.ok(out.primary === 1, `primary actions ${out.primary}`);
    c.ok(out.secondary.length > 0 && out.secondary.length <= 4, `secondary row ${JSON.stringify(out.secondary)}`);
    c.ok(out.textareas === 1, `note boxes ${out.textareas}`);
    c.ok(out.closedAfterResolve, 'Resolve did not close the panel');
    c.ok(out.toast.lines >= 1 && out.toast.lines <= 2, `toast lines ${out.toast.lines}`);
    c.ok(out.toast.buttons?.includes('Undo'), `toast buttons ${JSON.stringify(out.toast.buttons)}`);
    c.ok(out.reopened, 'Undo did not reopen the panel');
    return c.failures;
  },
};
main(spec, import.meta.url);
