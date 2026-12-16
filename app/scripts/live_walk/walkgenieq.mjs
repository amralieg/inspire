// REQ-1233 / REQ-028: ask the generated App's Genie panel questions at 1440x900 and 1280x800; record each answer's length against the contract (< 300 chars).
// Usage: --genapp <generated App URL> [--q "q1|q2|q3"]. One screenshot per question and viewport, named by row id. The walk token must be allowed on the generated App.
import { writeFileSync } from 'node:fs';
import { args, launch, openContext, settle, results, mark, since } from './walklib.mjs';

export const CONTRACT_CHARS = 300;
export const QUESTIONS = ['How many records need attention, and which is first?', 'How many records are there in total?', 'Which record has the highest score, and what is it?'];
const a = args();
const out = a.out;
const qs = a.q ? String(a.q).split('|') : QUESTIONS;
const res = results(out, { walk: 'REQ-1233-genie-short-answer', genapp: a.genapp });
const browser = await launch();
const logText = (page) => page.locator('[role=log][aria-label="Genie conversation"]').innerText().catch(() => '');
for (const viewport of ['desktop', 'laptop']) {
  const ctx = await openContext(browser, { viewport, theme: 'light' });
  const { page, log } = ctx;
  await page.goto(a.genapp, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 6000);
  const panel = page.locator('aside[aria-label="Ask Genie"]');
  if (!(await panel.count())) { await page.getByRole('button', { name: /^Ask Genie$/ }).first().click({ timeout: 20000 }).catch(() => {}); await settle(page, 2000); }
  for (const [i, q] of qs.entries()) {
    const id = `Q${i + 1}_${viewport}`; const m = mark(log); const row = { id, viewport, question: q };
    try {
      const before = await logText(page);
      await panel.locator('form input').first().fill(q);
      await panel.getByRole('button', { name: 'Send' }).click();
      let last = '', stable = 0;
      for (let t = 0; t < 120 && stable < 4; t++) { await page.waitForTimeout(3000); const now = await logText(page); stable = now !== before && now === last && !(await panel.getByRole('button', { name: 'Send' }).isDisabled().catch(() => false)) ? stable + 1 : 0; last = now; }
      row.answer = last.slice(before.length).trim();
      row.chars = row.answer.length; row.withinContract = row.chars > 0 && row.chars < CONTRACT_CHARS;
    } catch (e) { row.error = String(e.message).split('\n')[0].slice(0, 300); }
    row.shot = `shots/${id}.png`; await page.screenshot({ path: `${out}/${row.shot}` }).catch(() => {});
    Object.assign(row, since(log, m));
    row.rag = !row.error && row.withinContract && !row.consoleErrors.length && !row.pageErrors.length && !row.badResponses.length ? 'PASS' : 'FAIL';
    res.rows.push(row); res.save(); console.log(`${row.rag} ${id} chars=${row.chars} ${row.error || ''}`);
  }
  await ctx.context.close();
}
await browser.close();
process.exit(res.rows.some((r) => r.rag === 'FAIL') ? 1 : 0);
