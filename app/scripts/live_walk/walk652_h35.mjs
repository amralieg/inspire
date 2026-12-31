// REQ-652 live walk: open Calculate value, step through every page; each page must show a question, an explainer and an example (data-step-question/-explainer/-example), none empty.
// Usage: --session <run id> [--viewport desktop|laptop]. One row and one screenshot per page and viewport.
import { UC_SELECT } from './walkpick.mjs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

// Returns the failures of one wizard page from the three StepQuestion texts.
export function stepFailures({ question, explainer, example }) {
  const f = [];
  if (!String(question || '').trim()) f.push('no question');
  if (!String(explainer || '').trim()) f.push('empty explainer');
  if (!/^For example: \S/.test(String(example || '').trim())) f.push('no example');
  return f;
}

// A wizard page is judged only once it has left the loading note: 'ready' shows a question, 'error' shows an alert.
export function pageState({ loading, question, alert }) {
  if (loading || (!question && !String(alert || '').trim())) return 'loading';
  return question ? 'ready' : 'error';
}

// Text of a locator that may be absent: a short timeout, so a missing node costs 1 s and not Playwright's 30 s default (60 loop turns of 30 s were 30 min of waiting per viewport).
export const QUICK_MS = 1000;
export const quickText = async (loc) => (await loc.first().innerText({ timeout: QUICK_MS }).catch(() => '')).trim();

// A use case that already has a value opens the Edit value panel (REQ-771), not the wizard; Recalculate leaves it for the wizard. Returns whether it clicked.
export async function enterWizard(dlg) {
  const rc = dlg.getByRole('button', { name: /^Recalculate/ });
  if (!(await rc.count())) return false;
  await rc.first().click(); return true;
}

async function run() {
  const { args, launch, openContext, settle, results, mark, since, APP } = await import('./walklib.mjs');
  const a = args(); const out = a.out; const session = a.session;
  if (!session) throw new Error('--session required');
  const res = results(out, { walk: 'walk652', session });
  const browser = await launch(); let red = 0;
  for (const viewport of a.viewport ? [a.viewport] : ['desktop', 'laptop']) {
    const ctx = await openContext(browser, { viewport, theme: 'light' });
    const { page, log } = ctx; const dlg = page.locator('[role=dialog]');
    const push = (r) => { r.viewport = viewport; r.rag = r.failures.length || r.consoleErrors?.length || r.pageErrors?.length || r.badResponses?.length ? 'FAIL' : 'PASS'; if (r.rag !== 'PASS') red++; res.rows.push(r); res.save(); console.log(`${r.rag} ${r.id} ${viewport} ${r.failures.join('; ')}${r.dialogText ? ` || dialogText: ${r.dialogText}` : ''}`); };
    let m = mark(log);
    const open = { id: 'REQ-652_open', title: 'Calculate value dialog opens', failures: [] };
    try {
      await page.goto(`${APP}/#/review/${session}`, { waitUntil: 'domcontentloaded', timeout: 60000 }); await settle(page, 4000);
      await page.getByRole('checkbox', { name: UC_SELECT }).first().waitFor({ timeout: 60000 });
      await page.getByRole('button', { name: /^(Calculate value|Edit value)/ }).first().click(); await dlg.first().waitFor({ state: 'visible', timeout: 20000 }); await enterWizard(dlg.first()); await settle(page, 1500);
    } catch (e) { open.failures.push(String(e.message).split('\n')[0].slice(0, 250)); }
    open.shot = `shots/${open.id}_${viewport}.png`; await page.screenshot({ path: `${out}/${open.shot}` }).catch(() => {});
    Object.assign(open, since(log, m)); push(open);
    if (open.rag !== 'PASS') { await ctx.context.close(); continue; }
    for (let step = 1; step <= 14; step++) {
      await page.waitForTimeout(1500); m = mark(log);
      let state = 'loading', alertText = '';
      for (let w = 0; w < 60 && state === 'loading'; w++) {
        alertText = await quickText(dlg.locator('[role=alert]'));
        state = pageState({ loading: await dlg.locator('[data-wizard-loading]').count(), question: await dlg.locator('[data-step-question]').count(), alert: alertText });
        if (state === 'loading') await page.waitForTimeout(2000);
      }
      const t = (sel) => quickText(dlg.locator(sel));
      const q = await t('[data-step-question]'), ex = await t('[data-step-explainer]'), eg = await t('[data-step-example]');
      const r = { id: `REQ-652_step${String(step).padStart(2, '0')}`, title: `Value wizard page ${step}`, question: q, explainer: ex, example: eg, failures: stepFailures({ question: q, explainer: ex, example: eg }) };
      if (r.failures.length) r.dialogText = (await quickText(dlg)).replace(/\s+/g, ' ').slice(0, 400) + (alertText ? ` | alert: ${alertText}` : '') + ` | state: ${state}`;
      r.shot = `shots/${r.id}_${viewport}.png`; await page.screenshot({ path: `${out}/${r.shot}` }).catch(() => {});
      Object.assign(r, since(log, m)); push(r);
      const next = dlg.getByRole('button', { name: /^Next/ });
      if (!(await next.count())) break;
      for (let w = 0; w < 40 && (await next.first().isDisabled().catch(() => false)); w++) await page.waitForTimeout(3000);
      await next.first().click().catch(() => {});
    }
    await page.keyboard.press('Escape').catch(() => {}); await ctx.context.close();
  }
  await browser.close(); res.save(); process.exit(red ? 1 : 0);
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await run();
