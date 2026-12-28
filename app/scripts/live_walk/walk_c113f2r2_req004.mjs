// REQ-004: Measure (value at stake) wizard lets a person define how the money is calculated.
// Usage: --session <id>. Opens #/review/<session>, opens the Calculate value dialog of the first use case, walks Next to the
// measure section and its money rule editor, and checks the rule's boxes (closed periods, statuses) are drawn with an edge.
// PASS only when the editor is reached, has choices to define the calculation, its text boxes are visible with an edge, and no console/4xx/5xx.
import { args, launch, openContext, settle, results, mark, since, APP } from './walklib.mjs';
const a = args(); const out = a.out; const session = a.session;
if (!session) throw new Error('--session required');
const res = results(out, { walk: 'c113f2r2-req004', session });
const browser = await launch();
for (const viewport of ['desktop', 'laptop']) {
  const { page, log } = await openContext(browser, { viewport, theme: 'light' });
  const m = mark(log); const r = { id: 'REQ-004', viewport, steps: [] }; const step = (s) => { r.steps.push(s); console.log(`[${viewport}] ${s}`); };
  try {
    await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
    r.assets = await page.evaluate(() => [...document.querySelectorAll('script[src]')].map((e) => e.src.split('/').pop()));
    step('opened review');
    // the first row's value box carries its own Edit button (the row title has one too)
    const valueEdit = page.locator('button:has-text("Edit")').nth(1);
    await valueEdit.click({ timeout: 20000 }); await settle(page, 2500);
    step('clicked the row value Edit');
    await page.getByRole('button', { name: 'Recalculate', exact: true }).click({ timeout: 20000 }); await settle(page, 3000);
    step('clicked Recalculate');
    const dlg = page.locator('[role=dialog]:has-text("Calculating Value at Stake")').last(); await dlg.waitFor({ timeout: 20000 });
    r.dialogTitle = (await dlg.locator('h1,h2,[id$=title]').first().innerText().catch(() => '')).slice(0, 120);
    // the dialog opens on its last step; the measure section sits on the Data step (the first card's Edit)
    await dlg.locator('button:text-is("Edit")').first().click({ timeout: 15000 }).catch(async () => { await dlg.getByText('Data', { exact: true }).first().click(); }); await settle(page, 2000); step('opened Data step');
    r.measureSettings = await page.locator('[data-measure-settings]').count();
    if (!(await page.locator('[data-money-rule-editor]').count())) {
      const sum = page.locator('[data-measure-settings] summary'); if (await sum.count()) { if (!(await page.locator('[data-option-card="edit"]').isVisible().catch(() => false))) await sum.first().click(); }
      const edit = page.locator('[data-option-card="edit"]'); if (await edit.count()) { await edit.click(); await settle(page, 1500); step('clicked Edit measure card'); }
    }
    r.editor = await page.locator('[data-money-rule-editor]').count();
    r.stepsText = (await page.locator('[data-money-part]').allInnerTexts().catch(() => [])).map((t) => t.replace(/\s+/g, ' ').slice(0, 60));
    for (let i = 0; i < 8 && !(await page.locator('[data-money-window]').count()); i++) { const n = page.locator('[data-money-next]'); if (!(await n.count())) break; await n.click(); await settle(page, 1000); step('money Next'); }
    r.boxes = {};
    for (const sel of ['[data-money-window]', '[data-money-statuses]']) {
      const b = page.locator(sel).first();
      r.boxes[sel] = (await b.count()) ? await b.evaluate((el) => { const s = getComputedStyle(el); const bb = el.getBoundingClientRect(); return { w: Math.round(bb.width), h: Math.round(bb.height), edge: parseFloat(s.borderTopWidth) > 0 && s.borderTopStyle !== 'none' }; }) : null;
    }
    r.choices = await page.locator('[data-money-choices] input, [data-money-choices] select').count();
    r.sentence = (await page.locator('[data-money-sentence]').first().innerText().catch(() => '')).slice(0, 300);
    const fillable = page.locator('[data-money-statuses]').first();
    if (await fillable.count()) { await fillable.fill('closed, paid'); await settle(page, 1200); r.sentenceAfter = (await page.locator('[data-money-sentence]').first().innerText().catch(() => '')).slice(0, 300); step('typed statuses'); }
  } catch (e) { r.error = String(e.message).split('\n')[0].slice(0, 300); }
  r.shot = `shots/REQ-004_${viewport === 'desktop' ? '1440x900' : '1280x800'}.png`;
  await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
  Object.assign(r, since(log, m));
  const boxesOk = Object.values(r.boxes || {}).every((b) => b && b.w > 20 && b.h > 10 && b.edge);
  const dirty = r.consoleErrors.length || r.pageErrors.length || r.badResponses.length;
  r.rag = !r.error && r.editor && boxesOk && r.choices > 0 && !dirty ? 'PASS' : 'FAIL';
  res.rows.push(r); res.save(); console.log(r.rag, viewport, r.error || '', JSON.stringify({ editor: r.editor, boxes: r.boxes, choices: r.choices, bad: r.badResponses, con: r.consoleErrors.length, sentence: r.sentenceAfter }));
}
await browser.close();
